/**
 * Orders are completed on WhatsApp: after an order is saved, the customer is sent to the store's WhatsApp chat
 * with the full order already typed out, and just presses Send.
 */

/** Digits with country code, as wa.me expects. A bare 10-digit number is treated as Indian (+91). */
export const whatsappDigits = (value) => {
  const digits = String(value || '').replace(/\D/g, '').replace(/^0+/, '');
  if (digits.length === 10) return `91${digits}`;
  return digits.length >= 11 && digits.length <= 15 ? digits : '';
};

const rupees = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

export function whatsappOrderMessage(order, storeName = 'Be The Change') {
  const lines = [
    `Hi ${storeName}! I'd like to confirm my order.`,
    '',
    `*Order ${order.orderNumber}*`,
    ...(order.items || []).map((i) => `• ${i.productName}${i.variantName ? ` (${i.variantName})` : ''} × ${i.quantity} — ${rupees(Number(i.price) * i.quantity)}`),
    '',
    `Subtotal: ${rupees(order.subtotal)}`,
  ];
  if (Number(order.discountAmount) > 0) lines.push(`Discount${order.couponCode ? ` (${order.couponCode})` : ''}: -${rupees(order.discountAmount)}`);
  lines.push(`Shipping: ${Number(order.shippingFee) > 0 ? rupees(order.shippingFee) : 'Free'}`);
  lines.push(`*Total: ${rupees(order.totalAmount)}*`);
  lines.push('');
  lines.push(`Name: ${order.customerName}`);
  lines.push(`Phone: ${order.customerPhone}`);
  if (order.customerEmail) lines.push(`Email: ${order.customerEmail}`);
  lines.push(`Deliver to: ${[order.addressLine1, order.addressLine2, `${order.city}, ${order.state} - ${order.pincode}`].filter(Boolean).join(', ')}`);
  return lines.join('\n');
}

export const whatsappOrderUrl = (number, order, storeName) => {
  const digits = whatsappDigits(number);
  return digits ? `https://wa.me/${digits}?text=${encodeURIComponent(whatsappOrderMessage(order, storeName))}` : null;
};
