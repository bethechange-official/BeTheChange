import { useState, useEffect, useRef } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { CheckoutAuthModal } from '../components/cart/CheckoutAuthModal';
import { User } from 'lucide-react';
import { addressService } from '../services/addressService';
import { orderService } from '../services/orderService';
import { CouponField } from '../components/cart/CouponField';
import { PriceBreakdown } from '../components/cart/PriceBreakdown';
import { useSeo } from '../utils/seo';
import { trackEvent, analyticsItem } from '../utils/analytics';

export default function Checkout() {
  useSeo({ title: 'Checkout', noindex: true });
  const { items, coupon, removeCoupon, resetCart, cartLoading } = useCart();
  const orderPlacedRef = useRef(false);
  const { user, refreshOrders } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [savedAddresses, setSavedAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState('');

  const [form, setForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    addressLine1: '',
    addressLine2: '',
    city: '',
    state: '',
    pincode: '',
    isDefault: false,
  });

  useEffect(() => {
    if (user) {
      setForm(f => ({
        ...f,
        name: f.name || user.name || '',
        email: f.email || user.email || '',
        phone: f.phone || user.phone || '',
      }));
      // Load saved addresses
      addressService.getAddresses().then(response => {
        if (response.success) {
          setSavedAddresses(response.data.addresses);
          if (response.data.addresses.length > 0) {
            const defaultAddr = response.data.addresses.find(a => a.isDefault) || response.data.addresses[0];
            setSelectedAddressId(defaultAddr.id);
            setForm(f => ({
              ...f,
              addressLine1: defaultAddr.addressLine1,
              addressLine2: defaultAddr.addressLine2 || '',
              city: defaultAddr.city,
              state: defaultAddr.state,
              pincode: defaultAddr.pincode,
            }));
          }
        }
      });
    }
  }, [user]);

  const set = (k, v) => {
    setForm(f => ({ ...f, [k]: v }));
    // If user manually edits address fields, deselect the saved address
    const addressFields = ['addressLine1', 'addressLine2', 'city', 'state', 'pincode'];
    if (addressFields.includes(k)) {
      setSelectedAddressId('');
    }
  };

  const handleAddressSelect = (address) => {
    setSelectedAddressId(address.id);
    setForm(f => ({
      ...f,
      addressLine1: address.addressLine1,
      addressLine2: address.addressLine2 || '',
      city: address.city,
      state: address.state,
      pincode: address.pincode,
    }));
  };

  const validate = () => {
    const e = {};
    if (form.name.trim().length < 2) e.name = 'Enter your full name';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) e.email = 'Valid email required';
    if (form.phone.replace(/\D/g, '').length < 10) e.phone = 'Enter a 10-digit phone number';
    if (form.addressLine1.trim().length < 5) e.addressLine1 = 'Enter your house / street (at least 5 characters)';
    if (form.city.trim().length < 2) e.city = 'Required';
    if (form.state.trim().length < 2) e.state = 'Required';
    if (!/^\d{6}$/.test(form.pincode.trim())) e.pincode = 'Enter a 6-digit pincode';
    return e;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setLoading(true);

    try {
      const orderData = {
        addressId: selectedAddressId || undefined,
        name: form.name,
        email: form.email,
        phone: form.phone,
        addressLine1: form.addressLine1,
        addressLine2: form.addressLine2,
        city: form.city,
        state: form.state,
        pincode: form.pincode,
        couponCode: coupon?.code,
        paymentMethod: 'COD',
        saveAddress: Boolean(user && !selectedAddressId && form.isDefault),
      };

      const response = await orderService.createOrder(orderData);

      if (response.success) {
        // Navigate before emptying the cart: otherwise the empty-cart guard below redirects to /cart
        // and the customer never sees their confirmation. The server already cleared the cart.
        orderPlacedRef.current = true;
        navigate('/order-success', { state: response.data.order, replace: true });
        resetCart();
        refreshOrders?.();
      } else {
        setErrors({ submit: response.message });
      }
    } catch (error) {
      // 409 with a coupon message: the coupon stopped being valid (expired, limit reached…) after it was applied.
      // Drop it so the summary shows the real price, and let the customer review before placing the order again.
      if (error.status === 409 && coupon && /coupon/i.test(error.message)) {
        removeCoupon();
        setErrors({ submit: `${error.message}. The coupon has been removed — please review your total and place the order again.` });
      } else {
        setErrors({ submit: error.message });
      }
    } finally {
      setLoading(false);
    }
  };

  // begin_checkout once, when the bag has loaded.
  const checkoutTracked = useRef(false);
  useEffect(() => {
    if (cartLoading || checkoutTracked.current || !items.length) return;
    checkoutTracked.current = true;
    trackEvent('begin_checkout', { currency: 'INR', value: items.reduce((sum, i) => sum + i.price * i.qty, 0), coupon: coupon?.code, items: items.map((i) => analyticsItem(i, i.qty)) });
  }, [cartLoading, items, coupon]);

  if (cartLoading && !orderPlacedRef.current) {
    return <main className="min-h-[60vh] flex items-center justify-center text-sm text-[#8C8178]">Loading your bag…</main>;
  }

  if (items.length === 0 && !orderPlacedRef.current) {
    return <Navigate to="/cart" replace />;
  }

  return (
    <main className="pb-24 min-h-screen bg-white text-[#1F1A16]">
      <div className="max-w-[1200px] mx-auto px-6 md:px-10">
        <h1 className="font-serif text-4xl md:text-5xl text-[#1F1A16] mb-8">Checkout</h1>

        {/* Guest checkout warning banner if not logged in */}
        {!user && (
          <div className="mb-8 p-5 bg-white border border-[#E4DDD2] flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs">
            <div className="flex items-center gap-4">
              <div className="w-9 h-9 rounded-full bg-[#1F1A16] text-white flex items-center justify-center font-serif text-sm flex-shrink-0">
                <User size={16} />
              </div>
              <div>
                <p className="text-xs font-semibold text-[#1F1A16] uppercase tracking-wider">Checking out as Guest</p>
                <p className="text-xs text-[#666666] font-light mt-0.5">Sign in to save order history and use prefilled details.</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="px-5 py-2.5 bg-[#1F1A16] text-white hover:bg-[#3A322B] text-[10px] tracking-[0.2em] uppercase font-semibold transition-all self-start sm:self-auto"
            >
              Sign In / Register
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {errors.submit && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 text-sm font-light">
              {errors.submit}
            </div>
          )}
          <div className="grid lg:grid-cols-3 gap-10 lg:gap-16">
            {/* Form */}
            <div className="lg:col-span-2 space-y-10">
              <div>
                <h2 className="font-serif text-2xl text-[#1F1A16] mb-6">Customer Information</h2>
                <div className="grid md:grid-cols-2 gap-4">
                  <Input label="Full Name" value={form.name} onChange={e => set('name', e.target.value)} error={errors.name} placeholder="Your full name" />
                  <Input label="Email" type="email" value={form.email} onChange={e => set('email', e.target.value)} error={errors.email} placeholder="your@email.com" />
                  <Input label="Phone Number" type="tel" value={form.phone} onChange={e => set('phone', e.target.value)} error={errors.phone} placeholder="+91 00000 00000" />
                </div>
              </div>

              <div>
                <h2 className="font-serif text-2xl text-[#1F1A16] mb-6">Delivery Address</h2>

                {savedAddresses.length > 0 && (
                  <div className="mb-6">
                    <p className="text-sm text-[#8C8178] mb-3">Select saved address</p>
                    <div className="space-y-2">
                      {savedAddresses.map(addr => (
                        <button
                          key={addr.id}
                          type="button"
                          onClick={() => handleAddressSelect(addr)}
                          className={`w-full p-4 border rounded text-left transition-all ${
                            selectedAddressId === addr.id
                              ? 'border-[#1F1A16] bg-white'
                              : 'border-[#E4DDD2] hover:border-[#8C8178]'
                          }`}
                        >
                          <p className="font-medium text-[#1F1A16]">{addr.name}</p>
                          <p className="text-sm text-[#8C8178]">{addr.addressLine1}, {addr.city} - {addr.pincode}</p>
                          <p className="text-sm text-[#8C8178]">{addr.phone}</p>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="grid md:grid-cols-2 gap-4">
                  <div className="md:col-span-2">
                    <Input label="Address Line 1" value={form.addressLine1} onChange={e => set('addressLine1', e.target.value)} error={errors.addressLine1} placeholder="Street address, apartment, etc." />
                  </div>
                  <Input label="Address Line 2 (Optional)" value={form.addressLine2} onChange={e => set('addressLine2', e.target.value)} placeholder="Apartment, suite, etc." />
                  <Input label="City" value={form.city} onChange={e => set('city', e.target.value)} error={errors.city} placeholder="City" />
                  <Input label="State" value={form.state} onChange={e => set('state', e.target.value)} error={errors.state} placeholder="State" />
                  <Input label="Pincode" value={form.pincode} onChange={e => set('pincode', e.target.value)} error={errors.pincode} placeholder="000000" maxLength={6} />
                </div>

                {user && (
                  <div className="flex items-center gap-2 mt-2">
                    <input
                      type="checkbox"
                      id="saveAddress"
                      checked={form.isDefault}
                      onChange={e => set('isDefault', e.target.checked)}
                      className="w-4 h-4 text-[#1F1A16] border-[#E4DDD2] rounded focus:ring-[#1F1A16]"
                    />
                    <label htmlFor="saveAddress" className="text-sm text-[#8C8178]">Save as default address</label>
                  </div>
                )}
              </div>
            </div>

            {/* Summary */}
            <div className="bg-white p-6 md:p-8 border border-[#E4DDD2] h-fit">
              <h2 className="font-serif text-2xl text-[#1F1A16] mb-6">Order Summary</h2>
              <div className="space-y-4 mb-6">
                {items.map(item => (
                  <div key={item.cartItemId} className="flex gap-3 items-center">
                    <div className="w-12 h-14 bg-[#EFE9E0] flex-shrink-0 overflow-hidden">
                      {(item.images?.[0] || item.image) && <img src={item.images?.[0] || item.image} alt={item.name} className="w-full h-full object-cover" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-serif text-sm text-[#1F1A16] truncate">{item.name}</p>
                      <p className="text-xs text-[#8C8178]">{item.variant ? `${item.variant.name} · ` : ''}Qty: {item.qty}</p>
                    </div>
                    <span className="text-sm text-[#1F1A16] flex-shrink-0">₹{(Number(item.price) * item.qty).toLocaleString()}</span>
                  </div>
                ))}
              </div>
              <CouponField />
              <PriceBreakdown />
              <Button type="submit" loading={loading} className="w-full mt-6">
                Place Order on WhatsApp
              </Button>
              <p className="text-[11px] text-[#5E554D] text-center mt-3 leading-relaxed">
                We'll save your order and open WhatsApp with your order details ready — just press send to confirm it with us.
              </p>
              <p className="text-[10px] text-[#8C8178] text-center mt-3 leading-relaxed">
                By placing your order, you agree to our <Link to="/policies/terms" target="_blank" className="underline">Terms</Link>, <Link to="/policies/privacy" target="_blank" className="underline">Privacy Policy</Link> and <Link to="/policies/returns" target="_blank" className="underline">Returns Policy</Link>.
              </p>
            </div>
          </div>
        </form>
      </div>

      <CheckoutAuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
      />
    </main>
  );
}
