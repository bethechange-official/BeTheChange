import { useEffect, useState } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { trackEvent } from '../utils/analytics';
import { CheckCircle, MessageCircle } from 'lucide-react';
import { useStoreSettings } from '../utils/useStoreSettings';
import { whatsappOrderUrl } from '../utils/whatsapp';
import { Button } from '../components/ui/Button';
import { useSeo } from '../utils/seo';

export default function OrderSuccess() {
  useSeo({ title: 'Order Received', noindex: true });
  const { state } = useLocation();
  const settings = useStoreSettings();
  const whatsappUrl = state?.orderNumber && settings.loaded ? whatsappOrderUrl(settings.whatsapp, state, settings.store.name) : null;
  const [redirecting, setRedirecting] = useState(false);

  // Send the customer to WhatsApp once per order (coming back with the Back button doesn't send them again).
  useEffect(() => {
    if (!whatsappUrl) return undefined;
    const key = `btc_whatsapp_${state.orderNumber}`;
    try { if (sessionStorage.getItem(key)) return undefined; sessionStorage.setItem(key, '1'); } catch { /* ignore */ }
    setRedirecting(true);
    const timer = setTimeout(() => { window.location.href = whatsappUrl; }, 1500);
    return () => clearTimeout(timer);
  }, [whatsappUrl, state?.orderNumber]);

  useEffect(() => {
    if (!state?.orderNumber) return;
    const key = `btc_tracked_${state.orderNumber}`;
    try { if (sessionStorage.getItem(key)) return; sessionStorage.setItem(key, '1'); } catch { /* ignore */ }
    trackEvent('purchase', {
      transaction_id: state.orderNumber,
      currency: 'INR',
      value: Number(state.totalAmount || 0),
      shipping: Number(state.shippingFee || 0),
      coupon: state.couponCode || undefined,
      items: (state.items || []).map((i) => ({ item_id: i.productId, item_name: i.productName, item_variant: i.variantName || undefined, price: Number(i.price), quantity: i.quantity })),
    });
  }, [state]);

  if (!state) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-white">
        <div className="text-center">
          <p className="font-serif text-3xl text-[#8C8178]">No order found.</p>
          <Link to="/" className="text-sm text-[#1F1A16] underline mt-4 block">Go Home</Link>
        </div>
      </main>
    );
  }

  const orderId = state.orderNumber;
  const items = state.items || [];
  const subtotal = Number(state.subtotal || 0);
  const discount = Number(state.discountAmount || 0);
  const shippingFee = Number(state.shippingFee || 0);
  const total = Number(state.totalAmount || 0);
  const customer = {
    name: state.customerName,
    email: state.customerEmail,
    phone: state.customerPhone,
    address: [state.addressLine1, state.addressLine2].filter(Boolean).join(', '),
    city: state.city,
    state: state.state,
    pincode: state.pincode,
  };

  return (
    <main className="min-h-screen bg-white">
      <div className="max-w-[700px] mx-auto px-6 md:px-10 py-16 md:py-24">
        <div className="text-center mb-12">
          <div className="w-16 h-16 rounded-full bg-[#1F1A16] flex items-center justify-center mx-auto mb-6">
            <CheckCircle size={28} className="text-white" />
          </div>
          <p className="text-[10px] tracking-[0.3em] uppercase text-[#8C8178] mb-3">Order Received</p>
          <h1 className="font-serif text-4xl md:text-5xl text-[#1F1A16] mb-4">Thank you.</h1>
          <p className="text-sm text-[#8C8178] font-light leading-relaxed max-w-sm mx-auto">
            {redirecting
              ? 'Opening WhatsApp with your order details… just press send to confirm your order with us.'
              : 'Your order is saved. Send it to us on WhatsApp to confirm it — your order details are already typed out.'}
          </p>
          <p className="text-[11px] tracking-widest uppercase text-[#1F1A16] mt-4 font-medium">
            Order ID: {orderId}
          </p>
          {whatsappUrl && (
            <a
              href={whatsappUrl}
              className="mt-6 inline-flex items-center justify-center gap-2 bg-[#1F8F4E] hover:bg-[#18733F] text-white px-7 py-3.5 text-[11px] tracking-[0.2em] uppercase font-semibold transition-colors"
            >
              <MessageCircle size={16} />
              Send order on WhatsApp
            </a>
          )}
        </div>

        <div className="bg-white border border-[#E4DDD2] p-6 md:p-8 mb-6">
          <h2 className="font-serif text-xl text-[#1F1A16] mb-5">Order Summary</h2>
          <div className="space-y-4 mb-5">
            {items.map(item => (
              <div key={item.id} className="flex gap-4 items-center">
                <div className="w-14 h-16 bg-[#EFE9E0] flex-shrink-0 overflow-hidden">
                  {item.image && <img src={item.image} alt={item.productName} className="w-full h-full object-cover" />}
                </div>
                <div className="flex-1">
                  <p className="font-serif text-sm text-[#1F1A16]">{item.productName}{item.variantName && <span className="text-[#8C8178]"> · {item.variantName}</span>}</p>
                  <p className="text-xs text-[#8C8178]">Qty: {item.quantity}</p>
                </div>
                <span className="text-sm text-[#1F1A16]">₹{(Number(item.price) * item.quantity).toLocaleString()}</span>
              </div>
            ))}
          </div>
          <div className="border-t border-[#E4DDD2] pt-4 space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-[#8C8178]">Subtotal</span>
              <span>₹{subtotal.toLocaleString()}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-sm text-green-700">
                <span>Coupon Discount{state.couponCode ? ` (${state.couponCode})` : ''}</span>
                <span>-₹{discount.toLocaleString()}</span>
              </div>
            )}
            <div className="flex justify-between text-sm">
              <span className="text-[#8C8178]">Shipping</span>
              <span>{shippingFee > 0 ? `₹${shippingFee.toLocaleString()}` : 'Free'}</span>
            </div>
            <div className="flex justify-between font-medium text-base border-t border-[#E4DDD2] pt-3">
              <span className="font-serif">Order total</span>
              <span>₹{total.toLocaleString()}</span>
            </div>
          </div>
        </div>

        <div className="bg-white border border-[#E4DDD2] p-6 md:p-8 mb-8">
          <h2 className="font-serif text-xl text-[#1F1A16] mb-4">Delivery To</h2>
          <div className="text-sm text-[#8C8178] space-y-1 font-light">
            <p className="text-[#1F1A16] font-medium">{customer.name}</p>
            <p>{customer.email}</p>
            <p>{customer.phone}</p>
            <p className="mt-2">{customer.address}, {customer.city}, {customer.state} — {customer.pincode}</p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Button as={Link} to={`/track-order?order=${encodeURIComponent(orderId)}&email=${encodeURIComponent(customer.email || '')}`} variant="outline" size="lg">Track Order</Button>
          <Button as={Link} to="/shop" size="lg">Continue Shopping</Button>
        </div>
      </div>
    </main>
  );
}
