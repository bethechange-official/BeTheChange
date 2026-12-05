import crypto from "crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { Response } from "express";
import { invalidateIdentityCache, prisma } from "../config/db";
import { env } from "../config/env";
import { AuthenticatedRequest, generateTokens, readRefreshToken } from "../middleware/auth.middleware";
import { AppError } from "../middleware/error.middleware";
import { errorResponse, successResponse } from "../utils/apiResponse";
import { refreshCookieOptions } from "../utils/cookies";
import { mergeGuestCart } from "../utils/storefront";
import { sendPasswordResetEmail } from "../utils/customerEmails";
import { siteUrl } from "../utils/mailer";

const RESET_TTL_MS = 30 * 60 * 1000;
const hashToken = (token: string) => crypto.createHash("sha256").update(token).digest("hex");

const publicUser = (user: { id: string; name: string; email: string; phone: string | null; role: string; createdAt?: Date }) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  phone: user.phone,
  role: user.role,
  ...(user.createdAt ? { createdAt: user.createdAt } : {}),
});

const authenticate = async (req: AuthenticatedRequest, res: Response, user: { id: string; name: string; email: string; phone: string | null; role: string; tokenVersion: number; createdAt?: Date }, statusCode = 200) => {
  const { accessToken, refreshToken } = generateTokens(user.id, "user", user.tokenVersion);
  res.cookie("userRefreshToken", refreshToken, refreshCookieOptions);
  await mergeGuestCart(req, res, user.id);
  successResponse(res, "Authentication successful", { user: publicUser(user), token: accessToken }, statusCode);
};

export const registerCustomer = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const email = String(req.body.email).trim().toLowerCase();
    const passwordHash = await bcrypt.hash(String(req.body.password), 12);
    try {
      const user = await prisma.user.create({
        data: {
          name: String(req.body.name).trim(),
          email,
          phone: req.body.phone ? String(req.body.phone).trim() : null,
          passwordHash,
        },
      });
      await authenticate(req, res, user, 201);
    } catch (e: any) {
      if (e?.code === "P2002") throw new AppError("An account with this email already exists. Sign in, or use \"Forgot password\" to set a new password.", 409);
      throw e;
    }
  } catch (error) {
    if (error instanceof AppError) return void errorResponse(res, error.message, error.statusCode);
    throw error;
  }
};

export const loginCustomer = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const user = await prisma.user.findUnique({ where: { email: String(req.body.email).trim().toLowerCase() } });
    if (!user || !(await bcrypt.compare(String(req.body.password), user.passwordHash))) {
      throw new AppError("Invalid email or password", 401);
    }
    if (!user.isActive) throw new AppError("Account is deactivated", 403);
    await authenticate(req, res, user);
  } catch (error) {
    if (error instanceof AppError) return void errorResponse(res, error.message, error.statusCode);
    throw error;
  }
};

export const refreshCustomerToken = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const token = req.cookies?.userRefreshToken;
    if (!token) throw new AppError("Refresh token not provided", 401);
    const decoded = jwt.verify(token, env.REFRESH_TOKEN_SECRET) as { id?: string; type?: string; v?: number };
    if (!decoded.id || decoded.type !== "user") throw new AppError("Invalid refresh token", 401);
    const user = await prisma.user.findUnique({ where: { id: decoded.id } });
    if (!user?.isActive) throw new AppError("User not found or inactive", 401);
    if ((decoded.v ?? 0) !== user.tokenVersion) throw new AppError("Session has ended, please sign in again", 401);
    const tokens = generateTokens(user.id, "user", user.tokenVersion);
    res.cookie("userRefreshToken", tokens.refreshToken, refreshCookieOptions);
    successResponse(res, "Token refreshed", { token: tokens.accessToken });
  } catch (error) {
    res.clearCookie("userRefreshToken", refreshCookieOptions);
    if (error instanceof AppError) return void errorResponse(res, error.message, error.statusCode);
    if (error instanceof jwt.JsonWebTokenError || error instanceof jwt.TokenExpiredError) {
      return void errorResponse(res, "Invalid or expired refresh token", 401);
    }
    throw error;
  }
};

export const getCustomerProfile = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
  if (!user) return void errorResponse(res, "User not found", 404);
  successResponse(res, "Profile retrieved", { user: publicUser(user) });
};

export const updateCustomerProfile = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const user = await prisma.user.update({
    where: { id: req.user!.id },
    data: {
      name: typeof req.body.name === "string" ? req.body.name.trim() : undefined,
      phone: req.body.phone === undefined ? undefined : (typeof req.body.phone === "string" && req.body.phone.trim()) || null,
    },
  });
  successResponse(res, "Profile updated", { user: publicUser(user) });
};

export const logoutCustomer = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const token = readRefreshToken(req.cookies?.userRefreshToken, "user");
  if (token) await prisma.user.updateMany({ where: { id: token.id, tokenVersion: token.v }, data: { tokenVersion: { increment: 1 } } });
  res.clearCookie("userRefreshToken", refreshCookieOptions);
  successResponse(res, "Logged out successfully");
};

/**
 * Always answers the same way, whether or not the email has an account, so it can't be used to find out
 * who is registered. If it does, a one-time link valid for 30 minutes is emailed.
 */
export const requestPasswordReset = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const email = String(req.body.email).trim().toLowerCase();
  const user = await prisma.user.findUnique({ where: { email } });
  if (user?.isActive) {
    // At most 3 links per account per hour.
    const recent = await prisma.passwordResetToken.count({ where: { userId: user.id, createdAt: { gt: new Date(Date.now() - 60 * 60 * 1000) } } });
    if (recent < 3) {
      const token = crypto.randomBytes(32).toString("hex");
      await prisma.passwordResetToken.create({ data: { userId: user.id, tokenHash: hashToken(token), expiresAt: new Date(Date.now() + RESET_TTL_MS) } });
      void sendPasswordResetEmail(user.email, user.name.split(" ")[0], siteUrl(`/reset-password?token=${token}`));
    }
  }
  successResponse(res, "If an account exists for this email, we've sent a link to reset the password.");
};

export const resetPassword = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const tokenHash = hashToken(String(req.body.token));
  const passwordHash = await bcrypt.hash(String(req.body.password), 12);
  const userId = await prisma.$transaction(async (tx) => {
    // Claim the token atomically so it can only be used once.
    const record = await tx.passwordResetToken.findUnique({ where: { tokenHash } });
    if (!record || record.usedAt || record.expiresAt < new Date()) return null;
    const claimed = await tx.passwordResetToken.updateMany({ where: { id: record.id, usedAt: null }, data: { usedAt: new Date() } });
    if (claimed.count !== 1) return null;
    // New password, sign out every existing session, and void any other outstanding links.
    await tx.user.update({ where: { id: record.userId }, data: { passwordHash, tokenVersion: { increment: 1 } } });
    await tx.passwordResetToken.updateMany({ where: { userId: record.userId, usedAt: null }, data: { usedAt: new Date() } });
    return record.userId;
  });
  if (!userId) return void errorResponse(res, "This reset link is invalid or has expired. Please request a new one.", 400);
  invalidateIdentityCache(userId, "user");
  successResponse(res, "Your password has been updated. You can sign in now.");
};
