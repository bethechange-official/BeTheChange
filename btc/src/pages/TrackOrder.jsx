import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Package, Truck, ExternalLink } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { OrderTimeline, ORDER_STATUS_TEXT } from '../components/order/OrderTimeline';
import { orderService } from '../services/orderService';
import { useSeo } from '../utils/seo';

const money = (n) => `₹${Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

export default function TrackOrder() {
  useSeo({ title: 'Track your order', noindex: true });
  const [params] = useSearchParams();
  const [form, setForm] = useState({ orderNumber: params.get('order') || '', email: params.get('email') || '' });
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const autoSubmitted = useRef(false);

  const lookup = async (values) => {
    if (!values.orderNumber.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
      setError('Enter your order number and the email you used at checkout.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const response = await orderService.trackOrder(values.orderNumber.trim(), values.email.trim());
      setOrder(response.data.order);
    } catch (err) {
      setOrder(null);
      setError(err.message || 'Could not find that order.');
    } finally {
      setLoading(false);
    }
  };

  // Links in our emails carry the order number and email, so look the order up straight away.
  useEffect(() => {
    if (autoSubmitted.current || !params.get('order') || !params.get('email')) return;
    autoSubmitted.current = true;
    lookup({ orderNumber: params.get('order'), email: params.get('email') });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const input = 'w-full border border-[#E4DDD2] px-3 py-3 text-sm outline-none focus:border-[#1F1A16] bg-white';

  return (
    <main className="min-h-[70vh] bg-white">
      <div className="max-w-3xl mx-auto px-5 py-14 md:py-20">
        <p className="text-[10px] tracking-[0.32em] uppercase text-[#A2785A] font-medium mb-4">Order tracking</p>
        <h1 className="font-serif text-4xl md:text-5xl text-[#1F1A16]">Where's my order?</h1>

        <form
          onSubmit={(e) => { e.preventDefault(); lookup(form); }}
          className="mt-8 grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-3 items-end"
          noValidate
        >
          <label className="block">
            <span className="text-[10px] tracking-[0.2em] uppercase text-[#8C8178]">Order number</span>
            <input className={`${input} mt-1.5 uppercase`} placeholder="BTC-…" value={form.orderNumber} onChange={(e) => setForm((f) => ({ ...f, orderNumber: e.target.value }))} />
          </label>
          <label className="block">
            <span className="text-[10px] tracking-[0.2em] uppercase text-[#8C8178]">Email used at checkout</span>
            <input className={`${input} mt-1.5`} type="email" autoComplete="email" placeholder="you@example.com" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} />
          </label>
          <Button type="submit" disabled={loading}>{loading ? 'Finding…' : 'Track'}</Button>
        </form>
        <p className="mt-3 text-xs text-[#8C8178] font-light">Your order number is in your confirmation email. Signed in? See all orders in <Link to="/account" className="underline">your account</Link>.</p>
        {error && <p role="alert" className="mt-5 text-sm text-red-600">{error}</p>}

        {order && (
          <section className="mt-10 border border-[#E4DDD2]">
            <header className="p-6 border-b border-[#EFE9E0] flex flex-wrap justify-between gap-4">
              <div>
                <p className="text-[9px] tracking-[0.2em] uppercase text-[#8C8178]">Order</p>
                <p className="font-serif text-2xl text-[#1F1A16]">{order.orderNumber}</p>
                <p className="text-xs text-[#8C8178] mt-1">Placed {new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
              </div>
              <div className="text-right">
                <p className="text-[9px] tracking-[0.2em] uppercase text-[#8C8178]">Status</p>
                <p className="font-serif text-2xl text-[#1F1A16]">{ORDER_STATUS_TEXT[order.orderStatus] || order.orderStatus}</p>
              </div>
            </header>

            <div className="p-6 border-b border-[#EFE9E0]">
              <OrderTimeline status={order.orderStatus} />
              {(order.courierName || order.trackingNumber) && (
                <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-[#1F1A16] bg-[#F8F5F0] p-4">
                  <span className="inline-flex items-center gap-2"><Truck size={15} /> {order.courierName || 'Courier'}</span>
                  {order.trackingNumber && <span>Tracking no. <strong className="font-medium">{order.trackingNumber}</strong></span>}
                  {order.trackingUrl && (
                    <a href={order.trackingUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 underline">
                      Track with courier <ExternalLink size={12} />
                    </a>
                  )}
                </div>
              )}
            </div>

            <div className="p-6 space-y-3">
              {order.items.map((item, i) => (
                <div key={i} className="flex items-center gap-4">
                  <div className="w-14 h-14 bg-[#EFE9E0] flex-shrink-0 overflow-hidden flex items-center justify-center">
                    {item.image ? <img src={item.image} alt="" className="w-full h-full object-cover" /> : <Package size={16} className="text-[#8C8178]" />}
                  </div>
                  <p className="flex-1 font-serif text-base text-[#1F1A16]">{item.productName}{item.variantName && <span className="text-sm text-[#8C8178]"> · {item.variantName}</span>} <span className="text-xs text-[#8C8178] font-sans">× {item.quantity}</span></p>
                  <span className="text-sm">{money(item.price * item.quantity)}</span>
                </div>
              ))}
              <dl className="pt-4 mt-2 border-t border-[#EFE9E0] text-sm space-y-1.5">
                <div className="flex justify-between"><dt className="text-[#8C8178]">Subtotal</dt><dd>{money(order.subtotal)}</dd></div>
                {order.discountAmount > 0 && <div className="flex justify-between"><dt className="text-[#8C8178]">Coupon {order.couponCode}</dt><dd>−{money(order.discountAmount)}</dd></div>}
                <div className="flex justify-between"><dt className="text-[#8C8178]">Shipping</dt><dd>{order.shippingFee > 0 ? money(order.shippingFee) : 'Free'}</dd></div>
                <div className="flex justify-between font-medium text-base pt-1"><dt>Total</dt><dd>{money(order.totalAmount)}</dd></div>
                <p className="text-xs text-[#8C8178] pt-1">
                  {order.paymentMethod === 'COD' ? 'Cash on Delivery' : order.paymentStatus === 'PAID' ? 'Paid online' : 'Online payment'} · Delivering to {order.city}, {order.state} {order.pincode}
                </p>
              </dl>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
