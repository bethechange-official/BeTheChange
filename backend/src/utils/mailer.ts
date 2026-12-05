import nodemailer, { Transporter } from "nodemailer";
import { z } from "zod";
import { env } from "../config/env";

/**
 * Shared Gmail SMTP sender (Google App Password) for every email the store sends:
 * admin order alerts, customer order emails and password resets.
 */

let transporter: Transporter | null = null;
const getTransporter = () => {
  transporter ??= nodemailer.createTransport({
    service: "gmail",
    auth: { user: env.GMAIL_USER, pass: env.GMAIL_APP_PASSWORD },
    connectionTimeout: 15000,
    greetingTimeout: 15000,
    socketTimeout: 20000,
  });
  return transporter;
};

/** Test hook: route mail through another transport (e.g. nodemailer's jsonTransport). */
export const setMailTransportForTests = (t: Transporter | null) => {
  transporter = t;
};

export const isEmail = (v: string) => z.string().email().safeParse(v).success;

/** Why emails cannot be sent with the current settings, or null when they can. */
export const mailConfigProblem = (): string | null => {
  if (!env.GMAIL_USER || !env.GMAIL_APP_PASSWORD) return "Email is not set up: add GMAIL_USER and GMAIL_APP_PASSWORD to the backend .env";
  if (!isEmail(env.GMAIL_USER)) return "GMAIL_USER is not a valid email address";
  if (env.GMAIL_APP_PASSWORD.length !== 16) return "GMAIL_APP_PASSWORD must be the 16-character Google App Password (not the Gmail account password)";
  return null;
};

export const sendMail = async (message: { to: string | string[]; subject: string; text: string; html: string; fromName?: string; replyTo?: string }) => {
  const problem = mailConfigProblem();
  if (problem) throw new Error(problem);
  await getTransporter().sendMail({
    from: { name: message.fromName || env.EMAIL_FROM_NAME, address: env.GMAIL_USER! },
    to: message.to,
    replyTo: message.replyTo,
    subject: message.subject,
    text: message.text,
    html: message.html,
  });
};

/** Public storefront URL used in email links. */
export const siteUrl = (path = "") => `${(env.PUBLIC_SITE_URL || env.FRONTEND_ORIGINS[0] || "").replace(/\/$/, "")}${path}`;

// Customer-entered text goes into HTML, so it is always escaped.
export const esc = (value: unknown) =>
  String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export const rupees = (n: number) =>
  `₹${n.toLocaleString("en-IN", { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })}`;

/** Branded HTML wrapper. `body` must already be escaped HTML. */
export const emailLayout = (eyebrow: string, heading: string, body: string) => `<!doctype html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;padding:24px;background:#F8F5F0;font-family:Arial,Helvetica,sans-serif;color:#1F1A16">
  <div style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #E4DDD2">
    <div style="background:#1F1A16;color:#F8F5F0;padding:20px 24px">
      <div style="font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#C9B8A3">${esc(eyebrow)}</div>
      <div style="font-size:22px;margin-top:4px">${esc(heading)}</div>
    </div>
    <div style="padding:20px 24px;font-size:14px;line-height:1.6">${body}</div>
    <div style="padding:14px 24px;border-top:1px solid #EFE9E0;font-size:11px;color:#8C8178">${esc(env.EMAIL_FROM_NAME)} · <a href="${esc(siteUrl())}" style="color:#8C8178">${esc(siteUrl().replace(/^https?:\/\//, ""))}</a></div>
  </div>
</body></html>`;

export const button = (href: string, label: string) =>
  `<p style="margin:20px 0"><a href="${esc(href)}" style="display:inline-block;background:#1F1A16;color:#F8F5F0;text-decoration:none;padding:12px 22px;font-size:12px;letter-spacing:2px;text-transform:uppercase">${esc(label)}</a></p>`;
