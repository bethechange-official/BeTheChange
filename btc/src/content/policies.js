/**
 * Store policies. Each section is { heading, body: string[] } and bodies may use {email}, {phone}, {address},
 * {storeName}, {shippingFee} and {freeShippingThreshold}, which are filled in from Admin → Settings.
 *
 * IMPORTANT: this is a starting template for an Indian D2C skincare store. Have it reviewed by the business
 * (and ideally a lawyer) before relying on it, and keep it in line with how orders are actually handled.
 */
export const LAST_UPDATED = '5 December 2026';

export const policies = {
  shipping: {
    title: 'Shipping Policy',
    intro: 'How and when your order reaches you.',
    sections: [
      { heading: 'Where we ship', body: ['We currently ship to serviceable pincodes across India. If your pincode cannot be served, we will contact you and cancel the order with a full refund of any amount paid.'] },
      { heading: 'Processing time', body: ['Orders are packed and handed to our courier partner within 1–2 business days (Monday to Saturday, excluding public holidays). Orders placed after 2 PM or on a Sunday are processed the next business day.'] },
      { heading: 'Delivery time', body: ['Most orders arrive within 3–7 business days of dispatch, depending on your location. Remote areas can take longer. Delivery estimates are not guaranteed, as they depend on the courier.'] },
      { heading: 'Shipping charges', body: ['Shipping is ₹{shippingFee} per order, and free on orders of ₹{freeShippingThreshold} or more (after discounts). The exact charge is shown in your bag and at checkout before you place the order.'] },
      { heading: 'Tracking', body: ['We email you when your order ships, with the courier name and tracking number. You can also check the status any time on the Track Your Order page using your order number and email.'] },
      { heading: 'Failed or refused deliveries', body: ['If a delivery fails because the address was incorrect or nobody was available after the courier\'s attempts, the parcel returns to us. We will contact you to re-ship it (re-shipping may be charged) or refund prepaid orders minus the shipping cost. Repeatedly refused Cash on Delivery orders may lose access to COD.'] },
      { heading: 'Damaged parcels', body: ['If the outer package looks damaged or tampered with, please refuse it or record an unboxing video, and write to us at {email} within 48 hours of delivery.'] },
    ],
  },
  returns: {
    title: 'Returns & Refunds',
    intro: 'Our promise if something isn\'t right.',
    sections: [
      { heading: 'Damaged, defective or wrong items', body: ['If an item arrives damaged, leaking, expired or different from what you ordered, email {email} within 48 hours of delivery with your order number and photos (an unboxing video helps). We will send a free replacement or a full refund, including shipping.'] },
      { heading: 'Returns of unopened products', body: ['You can return unused, unopened products with their seal intact within 7 days of delivery. Write to {email} to start a return. Once we receive and check the product, we refund the product price. Original shipping charges are not refunded unless the return is due to our error.'] },
      { heading: 'Items we can\'t take back', body: ['For hygiene and safety, opened or used skincare, haircare and personal care products cannot be returned unless they are damaged or defective. Free gifts and samples are not returnable.'] },
      { heading: 'Cancellations', body: ['You can cancel an order free of charge until it ships: contact us at {email} or {phone} with your order number. Once an order has shipped, it can be returned under this policy instead.'] },
      { heading: 'How refunds are paid', body: ['Prepaid orders are refunded to the original payment method within 5–7 business days of approval; your bank may take a few more days to show it. For Cash on Delivery orders, we refund by UPI or bank transfer to an account you share with us.'] },
      { heading: 'Patch test', body: ['Our products are made for most skin types, but everyone\'s skin is different. Please patch test new products before full use. Reactions are not covered as defects, though we are always happy to advise; write to us.'] },
    ],
  },
  terms: {
    title: 'Terms & Conditions',
    intro: 'The terms that apply when you use this website and place orders with {storeName}.',
    sections: [
      { heading: 'About these terms', body: ['By using this website or placing an order you agree to these terms. We may update them from time to time; the version on this page at the time of your order applies to that order.'] },
      { heading: 'Products and information', body: ['We describe our products, ingredients and usage as accurately as we can. Product colours and textures may vary slightly from photos. Information on this site is not medical advice; consult a dermatologist for skin conditions.'] },
      { heading: 'Prices and payment', body: ['All prices are in Indian Rupees and include applicable GST. Shipping charges are shown at checkout. We accept Cash on Delivery and, where offered, online payment through our payment partner. We never see or store your card details.'] },
      { heading: 'Orders', body: ['An order is confirmed once you receive our confirmation email. We may cancel an order (with a full refund of any amount paid) if a product is out of stock, a price was clearly listed in error, the delivery address can\'t be served, or we suspect fraudulent or abusive activity.'] },
      { heading: 'Coupons', body: ['Coupons are subject to their stated conditions (validity, minimum order value, usage limits), can\'t be exchanged for cash and may be withdrawn at any time. One coupon can be used per order.'] },
      { heading: 'Your account', body: ['You are responsible for keeping your password confidential and for activity under your account. Tell us at {email} if you suspect unauthorised use.'] },
      { heading: 'Intellectual property', body: ['All content on this website, including text, images, logos and design, belongs to {storeName} or its licensors and may not be copied or used without our written permission.'] },
      { heading: 'Liability', body: ['To the extent permitted by law, our liability for any order is limited to the amount you paid for it. We are not liable for indirect losses, or for delays caused by events outside our control.'] },
      { heading: 'Governing law', body: ['These terms are governed by the laws of India. Courts in Hyderabad, Telangana have jurisdiction over any dispute.'] },
      { heading: 'Contact', body: ['{storeName}, {address}. Email {email} · Phone {phone}.'] },
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    intro: 'What personal data we collect, why, and the choices you have.',
    sections: [
      { heading: 'What we collect', body: ['When you order or create an account: your name, email, phone number, delivery address and order history. When you contact us: the details in your message. When you browse: technical data such as your device, browser and pages visited, and cookies described below.'] },
      { heading: 'How we use it', body: ['To process, deliver and support your orders; to send order, shipping and account emails (such as password resets); to prevent fraud and abuse; and to improve our website. We only send marketing emails if you subscribe, and every such email has an unsubscribe link.'] },
      { heading: 'Payments', body: ['Online payments are handled by our payment partner on their secure systems. We receive only a payment confirmation and reference, never your full card, UPI PIN or bank login details.'] },
      { heading: 'Who we share it with', body: ['Only with service providers who help us run the store, and only what they need: courier partners (name, phone, address), our payment partner, and our hosting and email providers. We do not sell your personal data.'] },
      { heading: 'Cookies', body: ['We use essential cookies to keep your bag and keep you signed in. If analytics is enabled, we use it to understand how the site is used in aggregate. You can block cookies in your browser, but the bag and sign-in will not work without the essential ones.'] },
      { heading: 'How long we keep it', body: ['Order records are kept as long as required for tax and accounting law. Account data is kept while your account is active. Contact messages are deleted when no longer needed.'] },
      { heading: 'Your rights', body: ['You can ask to see, correct or delete your personal data, or withdraw consent for marketing, by writing to {email}. You can update your name and phone in your account at any time. We respond within 30 days.'] },
      { heading: 'Security', body: ['Passwords are stored only as secure hashes, connections are encrypted (HTTPS) and access to customer data is limited to staff who need it.'] },
      { heading: 'Grievance contact', body: ['For any privacy concern or complaint, contact our grievance officer at {email} or {phone}, {address}.'] },
    ],
  },
};

export const faqs = [
  { q: 'How long does delivery take?', a: 'Orders ship within 1–2 business days and usually arrive 3–7 business days after dispatch, depending on your location.' },
  { q: 'How much is shipping?', a: 'Shipping is ₹{shippingFee} per order and free on orders of ₹{freeShippingThreshold} or more after discounts.' },
  { q: 'Do you offer Cash on Delivery?', a: 'Yes. You can choose Cash on Delivery at checkout for serviceable pincodes.' },
  { q: 'How do I track my order?', a: 'We email you a tracking number when your order ships. You can also enter your order number and email on the Track Your Order page.' },
  { q: 'Can I cancel or change my order?', a: 'Yes, until it ships. Contact us at {email} or {phone} with your order number as soon as possible.' },
  { q: 'What if my product arrives damaged?', a: 'Email {email} within 48 hours of delivery with photos and your order number, and we will replace or refund it.' },
  { q: 'Can I return a product I have opened?', a: 'For hygiene reasons opened products can\'t be returned unless they are damaged or defective. Unopened, sealed products can be returned within 7 days.' },
  { q: 'Are your products suitable for sensitive skin?', a: 'Each product page lists its ingredients and the skin types it suits. We always recommend a patch test before using a new product.' },
  { q: 'I checked out as a guest. Can I see my orders?', a: 'Yes: use Track Your Order with your order number and email. To get an account, sign up, or if the email already has one, use "Forgot password?" on the sign-in page to set a password.' },
  { q: 'How do I reset my password?', a: 'Click "Forgot password?" on the sign-in page and we will email you a link to set a new one.' },
];

export const fillPolicyText = (text, values) =>
  text.replace(/\{(\w+)\}/g, (match, key) => (values[key] ?? values[key] === 0 ? String(values[key]) : match));
