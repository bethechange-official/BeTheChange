import nodemailer, { Transporter } from "nodemailer";
import { prisma } from "../config/db";
import { z } from "zod";
import { env } from "../config/env";

/**
 * Emails the admin the full details of a new order through Gmail (SMTP with a Google App Password),
 * and records the outcome on the order (shown in the admin panel with a Resend button).
 *
 * Never throws: an email problem must not affect the order itself.
 */

const rupees = (n: number) =>
  `₹${n.toLocaleString("en-IN", { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })}`;

// Customer-entered text goes into HTML, so it is always escaped.
const esc = (value: unknown) =>
  String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const loadOrder = (orderId: string) =>
  prisma.order.findUniqueOrThrow({ where: { id: orderId }, include: { items: true } });

export type OrderForEmail = Awaited<ReturnType<typeof loadOrder>>;

export const buildOrderEmail = (o: OrderForEmail) => {
  const subtotal = Number(o.subtotal);
  const discount = Number(o.discountAmount);
  const shipping = Number(o.shippingFee);
  const total = Number(o.totalAmount);
  const payment = o.paymentMethod === "COD" ? "Cash on Delivery" : o.paymentMethod;
  const placedAt = o.createdAt.toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" });
  const address = [o.addressLine1, o.addressLine2, `${o.city}, ${o.state} ${o.pincode}`].filter(Boolean).join(", ");
  const items = o.items.map((i) => ({ name: i.productName, qty: i.quantity, amount: Number(i.price) * i.quantity }));
  const couponLabel = `Coupon${o.couponCode ? ` ${o.couponCode}` : ""}`;

  const subject = `New order ${o.orderNumber} · ${rupees(total)} · ${o.customerName}`;

  const text = [
    `New order ${o.orderNumber}`,
    placedAt,
    "",
    `Customer: ${o.customerName}`,
    `Phone: ${o.customerPhone}`,
    `Email: ${o.customerEmail}`,
    `Deliver to: ${address}`,
    "",
    "Items:",
    ...items.map((i) => `- ${i.qty} x ${i.name}: ${rupees(i.amount)}`),
    "",
    `Subtotal: ${rupees(subtotal)}`,
    ...(discount > 0 ? [`${couponLabel}: -${rupees(discount)}`] : []),
    `Shipping: ${shipping > 0 ? rupees(shipping) : "Free"}`,
    `Total: ${rupees(total)} (${payment})`,
  ].join("\n");

  const row = (label: string, value: string, strong = false) =>
    `<tr><td style="padding:4px 0;color:#8C8178">${esc(label)}</td><td style="padding:4px 0;text-align:right;${strong ? "font-weight:600;font-size:16px;color:#1F1A16" : "color:#1F1A16"}">${esc(value)}</td></tr>`;

  const html = `<!doctype html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;padding:24px;background:#F8F5F0;font-family:Arial,Helvetica,sans-serif;color:#1F1A16">
  <div style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #E4DDD2">
    <div style="background:#1F1A16;color:#F8F5F0;padding:20px 24px">
      <div style="font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#C9B8A3">New order</div>
      <div style="font-size:22px;margin-top:4px">${esc(o.orderNumber)} · ${esc(rupees(total))}</div>
      <div style="font-size:12px;color:#C9B8A3;margin-top:4px">${esc(placedAt)} · ${esc(payment)}</div>
    </div>
    <div style="padding:20px 24px">
      <h3 style="margin:0 0 8px;font-size:13px;letter-spacing:1px;text-transform:uppercase;color:#A2785A">Customer</h3>
      <p style="margin:0;line-height:1.6">
        <strong>${esc(o.customerName)}</strong><br>
        ${esc(o.customerPhone)} · <a href="mailto:${esc(o.customerEmail)}" style="color:#1F1A16">${esc(o.customerEmail)}</a><br>
        ${esc(address)}
      </p>

      <h3 style="margin:20px 0 8px;font-size:13px;letter-spacing:1px;text-transform:uppercase;color:#A2785A">Items</h3>
      <table style="width:100%;border-collapse:collapse;font-size:14px">
        ${items.map((i) => `<tr style="border-bottom:1px solid #EFE9E0"><td style="padding:8px 0">${esc(i.name)}</td><td style="padding:8px;color:#8C8178;white-space:nowrap">× ${i.qty}</td><td style="padding:8px 0;text-align:right;white-space:nowrap">${esc(rupees(i.amount))}</td></tr>`).join("")}
      </table>

      <table style="width:100%;border-collapse:collapse;font-size:14px;margin-top:12px">
        ${row("Subtotal", rupees(subtotal))}
        ${discount > 0 ? row(couponLabel, `−${rupees(discount)}`) : ""}
        ${row("Shipping", shipping > 0 ? rupees(shipping) : "Free")}
        ${row(`Total (${payment})`, rupees(total), true)}
      </table>
    </div>
  </div>
</body></html>`;

  return { subject, text, html };
};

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
export const setOrderEmailTransportForTests = (t: Transporter | null) => {
  transporter = t;
};

const recipients = () =>
  (env.ADMIN_NOTIFY_EMAIL || env.GMAIL_USER || "").split(",").map((e) => e.trim()).filter(Boolean);

const isEmail = (v: string) => z.string().email().safeParse(v).success;

/** Why order emails cannot be sent with the current settings, or null when they can. */
export const orderEmailConfigProblem = (): string | null => {
  if (!env.GMAIL_USER || !env.GMAIL_APP_PASSWORD) return "Email is not set up: add GMAIL_USER and GMAIL_APP_PASSWORD to the backend .env";
  if (!isEmail(env.GMAIL_USER)) return "GMAIL_USER is not a valid email address";
  if (env.GMAIL_APP_PASSWORD.length !== 16) return "GMAIL_APP_PASSWORD must be the 16-character Google App Password (not the Gmail account password)";
  const bad = recipients().filter((e) => !isEmail(e));
  if (bad.length) return `ADMIN_NOTIFY_EMAIL has invalid address(es): ${bad.join(", ")}`;
  return null;
};

export type EmailResult = { status: "SENT" | "FAILED" | "NOT_CONFIGURED"; error: string | null };

export const notifyAdminOfOrder = async (orderId: string): Promise<EmailResult> => {
  let result: EmailResult;
  try {
    const problem = orderEmailConfigProblem();
    if (problem) {
      result = { status: "NOT_CONFIGURED", error: problem };
    } else {
      const { subject, text, html } = buildOrderEmail(await loadOrder(orderId));
      await getTransporter().sendMail({
        from: { name: env.EMAIL_FROM_NAME, address: env.GMAIL_USER! },
        to: recipients(),
        subject,
        text,
        html,
      });
      result = { status: "SENT", error: null };
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`Order email failed for order ${orderId}:`, message);
    // Gmail answers 535 when the address/App Password pair is wrong.
    const hint = /535|Username and Password not accepted|Invalid login/i.test(message)
      ? " (check GMAIL_USER and that GMAIL_APP_PASSWORD is a Google App Password, not the account password)"
      : "";
    result = { status: "FAILED", error: `${message}${hint}`.slice(0, 1000) };
  }

  await prisma.order.update({
    where: { id: orderId },
    data: { emailStatus: result.status, emailError: result.error, emailSentAt: result.status === "SENT" ? new Date() : undefined },
  }).catch((error) => console.error(`Could not record email status for order ${orderId}:`, error));

  return result;
};
