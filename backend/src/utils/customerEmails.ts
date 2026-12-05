import { prisma } from "../config/db";
import { button, emailLayout, esc, mailConfigProblem, rupees, sendMail, siteUrl } from "./mailer";

/**
 * Emails sent to customers. All of them are best effort: they never throw, so an email problem
 * can't fail an order, a status change or a password reset request.
 */

const loadOrder = (orderId: string) => prisma.order.findUnique({ where: { id: orderId }, include: { items: true } });
type OrderWithItems = NonNullable<Awaited<ReturnType<typeof loadOrder>>>;

export const trackingUrl = (o: { orderNumber: string; customerEmail: string }) =>
  siteUrl(`/track-order?order=${encodeURIComponent(o.orderNumber)}&email=${encodeURIComponent(o.customerEmail)}`);

const orderSummaryHtml = (o: OrderWithItems) => {
  const discount = Number(o.discountAmount);
  const shipping = Number(o.shippingFee);
  const row = (label: string, value: string, strong = false) =>
    `<tr><td style="padding:4px 0;color:#8C8178">${esc(label)}</td><td style="padding:4px 0;text-align:right;${strong ? "font-weight:600" : ""}">${esc(value)}</td></tr>`;
  return `
    <table style="width:100%;border-collapse:collapse;font-size:14px">
      ${o.items.map((i) => `<tr style="border-bottom:1px solid #EFE9E0"><td style="padding:8px 0">${esc(i.variantName ? `${i.productName} (${i.variantName})` : i.productName)}</td><td style="padding:8px;color:#8C8178;white-space:nowrap">× ${i.quantity}</td><td style="padding:8px 0;text-align:right;white-space:nowrap">${esc(rupees(Number(i.price) * i.quantity))}</td></tr>`).join("")}
    </table>
    <table style="width:100%;border-collapse:collapse;font-size:14px;margin-top:12px">
      ${row("Subtotal", rupees(Number(o.subtotal)))}
      ${discount > 0 ? row(`Coupon${o.couponCode ? ` ${o.couponCode}` : ""}`, `−${rupees(discount)}`) : ""}
      ${row("Shipping", shipping > 0 ? rupees(shipping) : "Free")}
      ${row(`Total (${o.paymentMethod === "COD" ? "Cash on Delivery" : o.paymentStatus === "PAID" ? "Paid online" : "Online payment"})`, rupees(Number(o.totalAmount)), true)}
    </table>
    <p style="margin:16px 0 0;color:#8C8178">Delivering to ${esc([o.addressName, o.addressLine1, o.addressLine2, `${o.city}, ${o.state} ${o.pincode}`].filter(Boolean).join(", "))}</p>`;
};

const safely = async (label: string, send: () => Promise<void>) => {
  if (mailConfigProblem()) return; // email not set up: silently skip customer emails
  try {
    await send();
  } catch (error) {
    console.error(`${label} email failed:`, error instanceof Error ? error.message : error);
  }
};

export const sendOrderConfirmation = (orderId: string) =>
  safely(`Order confirmation (${orderId})`, async () => {
    const o = await loadOrder(orderId);
    if (!o) return;
    const firstName = o.customerName.split(" ")[0];
    await sendMail({
      to: o.customerEmail,
      fromName: "Be The Change",
      subject: `Order confirmed · ${o.orderNumber}`,
      text: [
        `Hi ${firstName}, thank you for your order ${o.orderNumber}.`,
        ...o.items.map((i) => `- ${i.quantity} x ${i.productName}${i.variantName ? ` (${i.variantName})` : ""}`),
        `Total: ${rupees(Number(o.totalAmount))}`,
        `Track your order: ${trackingUrl(o)}`,
      ].join("\n"),
      html: emailLayout("Order confirmed", o.orderNumber, `
        <p style="margin:0 0 12px">Hi ${esc(firstName)}, thank you for your order. We're preparing it now and will email you when it ships.</p>
        ${orderSummaryHtml(o)}
        ${button(trackingUrl(o), "Track your order")}`),
    });
  });

const statusCopy: Record<string, { subject: string; heading: string; body: string }> = {
  SHIPPED: { subject: "Your order is on its way", heading: "Shipped", body: "Good news: your order has shipped." },
  DELIVERED: { subject: "Your order was delivered", heading: "Delivered", body: "Your order has been delivered. We hope you love it." },
  CANCELLED: { subject: "Your order was cancelled", heading: "Cancelled", body: "Your order has been cancelled. If you paid online, the refund is on its way to your original payment method." },
  REFUNDED: { subject: "Your refund has been processed", heading: "Refunded", body: "Your refund has been processed to your original payment method. It can take 5-7 working days to appear." },
};

/** Emails the customer when their order ships, is delivered, cancelled or refunded. Other statuses send nothing. */
export const sendOrderStatusUpdate = (orderId: string, status: string) =>
  safely(`Order status ${status} (${orderId})`, async () => {
    const copy = statusCopy[status];
    if (!copy) return;
    const o = await loadOrder(orderId);
    if (!o) return;
    const shipment = status === "SHIPPED" && (o.courierName || o.trackingNumber)
      ? `<p style="margin:12px 0 0">${o.courierName ? `Courier: <strong>${esc(o.courierName)}</strong><br>` : ""}${o.trackingNumber ? `Tracking number: <strong>${esc(o.trackingNumber)}</strong>` : ""}${o.trackingUrl ? `<br><a href="${esc(o.trackingUrl)}" style="color:#1F1A16">Track with the courier</a>` : ""}</p>`
      : "";
    await sendMail({
      to: o.customerEmail,
      fromName: "Be The Change",
      subject: `${copy.subject} · ${o.orderNumber}`,
      text: `${copy.body}\nOrder ${o.orderNumber}\n${o.trackingNumber ? `Tracking number: ${o.trackingNumber}\n` : ""}Details: ${trackingUrl(o)}`,
      html: emailLayout(copy.heading, o.orderNumber, `<p style="margin:0">${esc(copy.body)}</p>${shipment}${button(trackingUrl(o), "View order")}`),
    });
  });

export const sendPasswordResetEmail = (to: string, name: string, resetLink: string) =>
  safely("Password reset", async () => {
    await sendMail({
      to,
      fromName: "Be The Change",
      subject: "Reset your Be The Change password",
      text: `Hi ${name}, use this link to set a new password. It expires in 30 minutes and works once.\n${resetLink}\nIf you didn't ask for this, ignore this email.`,
      html: emailLayout("Account", "Reset your password", `
        <p style="margin:0">Hi ${esc(name)}, use the button below to set a new password. The link expires in 30 minutes and works once.</p>
        ${button(resetLink, "Set a new password")}
        <p style="margin:0;color:#8C8178;font-size:12px">If you didn't ask for this, you can ignore this email; your password stays the same.</p>`),
    });
  });
