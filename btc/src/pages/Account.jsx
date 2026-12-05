import { useState, useEffect } from 'react';
import { Navigate, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { Toast } from '../components/ui/Toast';
import { User, Package, LogOut, Shield, Check, ShoppingBag, MapPin, Truck } from 'lucide-react';
import { motion } from 'framer-motion';
import { addressService } from '../services/addressService';
import { OrderTimeline, ORDER_STATUS_TEXT } from '../components/order/OrderTimeline';
import { useSeo } from '../utils/seo';

export default function Account() {
  useSeo({ title: 'My Account', noindex: true });
  const { user, loading: authLoading, logout, updateProfile, getUserOrders, refreshOrders } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('orders');
  const [toast, setToast] = useState(null);
  const [savedAddresses, setSavedAddresses] = useState([]);
  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    email: user?.email || '',
  });
  const [saved, setSaved] = useState(false);

  // The user is often still loading on first render (page refresh), so fill the form once it arrives.
  useEffect(() => {
    if (user) setProfileForm({ name: user.name || '', phone: user.phone || '', email: user.email || '' });
  }, [user]);

  useEffect(() => { refreshOrders?.(); }, [refreshOrders]);

  useEffect(() => {
    if (!user || activeTab !== 'addresses') return;
    addressService.getAddresses()
      .then(r => { if (r.success) setSavedAddresses(r.data.addresses); })
      .catch(() => undefined);
  }, [activeTab, user]);

  if (authLoading) {
    return <main className="min-h-screen flex items-center justify-center bg-white">Loading…</main>;
  }

  // Redirect if not logged in
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const realOrders = getUserOrders();

  const displayOrders = realOrders.map((order) => ({
    ...order,
    orderId: order.orderNumber,
    total: Number(order.totalAmount),
    status: order.orderStatus,
    createdAt: new Date(order.createdAt).toLocaleString(),
    items: (order.items || []).map((item) => ({
      ...item,
      name: item.variantName ? `${item.productName} (${item.variantName})` : item.productName,
      price: Number(item.price),
      images: item.image ? [item.image] : [],
    })),
  }));

  const handleProfileSave = async (e) => {
    e.preventDefault();
    const result = await updateProfile({ name: profileForm.name, phone: profileForm.phone });
    if (result.success) {
      setSaved(true);
      setToast('Profile updated successfully');
      setTimeout(() => setSaved(false), 3000);
    } else {
      setToast(result.message || 'Profile update failed');
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const initials = user.name
    ? user.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase()
    : 'U';

  return (
    <main className="pb-24 min-h-screen bg-white text-[#1F1A16]">
      <div className="max-w-[1300px] mx-auto px-6 md:px-10">
        
        {/* TOP HERO MEMBER CARD */}
        <div className="relative bg-[#1F1A16] text-white p-8 md:p-12 mb-10 overflow-hidden shadow-lg">
          <div className="absolute inset-0 z-0 opacity-25">
            <img
              src="https://images.unsplash.com/photo-1556228578-8c89e6adf883?w=1600&q=80"
              alt="Member Header"
              className="w-full h-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#1F1A16] via-[#1F1A16]/90 to-transparent" />
          </div>

          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-center gap-6">
              <div className="w-20 h-20 rounded-full bg-white text-[#1F1A16] font-serif text-3xl flex items-center justify-center font-bold flex-shrink-0 shadow-md">
                {initials}
              </div>
              <div>
                <div className="flex items-center gap-3 mb-2">
                  <span className="px-3 py-1 bg-white/15 backdrop-blur-sm text-white/90 text-[9px] tracking-[0.25em] uppercase font-medium">
                    MEMBER ACCOUNT
                  </span>
                  <span className="text-emerald-400 text-xs flex items-center gap-1 font-medium">
                    <Check size={12} /> Active Account
                  </span>
                </div>
                <h1 className="font-serif text-3xl md:text-5xl text-white font-normal leading-tight">{user.name}</h1>
                <p className="text-xs text-white/70 font-light mt-1">{user.email} &bull; Member since {user.createdAt ? new Date(user.createdAt).getFullYear() : new Date().getFullYear()}</p>
              </div>
            </div>

            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-2 border border-white/20 hover:border-white px-5 py-2.5 text-[10px] tracking-[0.2em] uppercase font-semibold text-white transition-all bg-white/10 hover:bg-white hover:text-[#1F1A16] self-start md:self-auto"
            >
              <LogOut size={13} />
              Sign Out
            </button>
          </div>
        </div>

        {/* MAIN DASHBOARD CONTENT GRID */}
        <div className="grid lg:grid-cols-12 gap-8">
          
          {/* LEFT SIDEBAR NAVIGATION */}
          <div className="lg:col-span-3">
            <div className="bg-white border border-[#E4DDD2] p-3 space-y-1.5 shadow-2xs sticky top-32">
              <p className="text-[9px] tracking-[0.25em] uppercase text-[#8C8178] font-semibold px-4 pt-3 pb-2">
                ACCOUNT MANAGEMENT
              </p>

              <button
                onClick={() => setActiveTab('orders')}
                className={`w-full flex items-center gap-3 px-4 py-3.5 text-[11px] tracking-[0.2em] uppercase font-semibold transition-all text-left ${activeTab === 'orders' ? 'bg-[#1F1A16] text-white shadow-sm' : 'text-[#1F1A16] hover:bg-white'}`}
              >
                <Package size={15} />
                <span>My Orders</span>
                <span className="ml-auto text-[10px] opacity-75">({displayOrders.length})</span>
              </button>

              <button
                onClick={() => setActiveTab('profile')}
                className={`w-full flex items-center gap-3 px-4 py-3.5 text-[11px] tracking-[0.2em] uppercase font-semibold transition-all text-left ${activeTab === 'profile' ? 'bg-[#1F1A16] text-white shadow-sm' : 'text-[#1F1A16] hover:bg-white'}`}
              >
                <User size={15} />
                <span>Profile Details</span>
              </button>

              <button
                onClick={() => setActiveTab('addresses')}
                className={`w-full flex items-center gap-3 px-4 py-3.5 text-[11px] tracking-[0.2em] uppercase font-semibold transition-all text-left ${activeTab === 'addresses' ? 'bg-[#1F1A16] text-white shadow-sm' : 'text-[#1F1A16] hover:bg-white'}`}
              >
                <MapPin size={15} />
                <span>Addresses</span>
              </button>

              <button
                onClick={() => setActiveTab('security')}
                className={`w-full flex items-center gap-3 px-4 py-3.5 text-[11px] tracking-[0.2em] uppercase font-semibold transition-all text-left ${activeTab === 'security' ? 'bg-[#1F1A16] text-white shadow-sm' : 'text-[#1F1A16] hover:bg-white'}`}
              >
                <Shield size={15} />
                <span>Security</span>
              </button>

              <div className="pt-3 border-t border-[#EFE9E0] mt-2">
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-3 px-4 py-3 text-[11px] tracking-[0.2em] uppercase font-semibold text-red-600 hover:bg-red-50 transition-colors text-left"
                >
                  <LogOut size={15} />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          </div>

          {/* RIGHT PANEL CONTENT */}
          <div className="lg:col-span-9">
            
            {/* 1. ORDERS TAB */}
            {activeTab === 'orders' && (
              <div className="space-y-6">
                <div className="bg-white border border-[#E4DDD2] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="font-serif text-2xl md:text-3xl text-[#1F1A16]">Order History</h2>
                    <p className="text-xs text-[#8C8178] mt-1 font-light">View and track all your recent purchases and delivery updates.</p>
                  </div>
                  <Link
                    to="/shop"
                    className="inline-flex items-center gap-2 px-5 py-2.5 border border-[#1F1A16] text-[#1F1A16] hover:bg-[#1F1A16] hover:text-white text-[10px] tracking-[0.2em] uppercase font-semibold transition-all"
                  >
                    <ShoppingBag size={13} />
                    <span>BROWSE SHOP</span>
                  </Link>
                </div>

                <div className="space-y-5">
                  {displayOrders.map((order, idx) => (
                    <motion.div
                      key={order.orderId || idx}
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.4, delay: idx * 0.08 }}
                      className="bg-white border border-[#E4DDD2] p-6 space-y-5 shadow-2xs hover:border-[#1F1A16] transition-colors"
                    >
                      {/* Order Header */}
                      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#EFE9E0]">
                        <div className="flex items-center gap-6">
                          <div>
                            <span className="text-[9px] tracking-[0.2em] uppercase text-[#8C8178]">Order Reference</span>
                            <p className="font-serif text-lg font-medium text-[#1F1A16]">{order.orderId}</p>
                          </div>
                          <div>
                            <span className="text-[9px] tracking-[0.2em] uppercase text-[#8C8178]">Date Placed</span>
                            <p className="text-xs text-[#1F1A16] font-medium">{order.createdAt}</p>
                          </div>
                        </div>

                        <div className="flex items-center gap-4">
                          <div>
                            <span className="text-[9px] tracking-[0.2em] uppercase text-[#8C8178]">Total Amount</span>
                            <p className="text-base font-semibold text-[#1F1A16]">₹{order.total?.toLocaleString()}</p>
                          </div>
                          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-[#E4DDD2] text-[10px] tracking-widest uppercase font-semibold text-[#1F1A16]">
                            <Truck size={12} className="text-emerald-700" />
                            {ORDER_STATUS_TEXT[order.status] || order.status}
                          </span>
                        </div>
                      </div>

                      {/* Items List */}
                      <div className="space-y-3 pt-1">
                        {order.items?.map(item => (
                          <div key={item.id} className="flex items-center gap-4 py-2 border-b border-[#F8F5F0] last:border-0">
                            <div className="w-14 h-14 bg-white border border-[#E4DDD2] overflow-hidden flex-shrink-0">
                              {(item.images?.[0]) && <img src={item.images?.[0]} alt={item.name} className="w-full h-full object-cover" />}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="font-serif text-base text-[#1F1A16] truncate">{item.name}</p>
                              <p className="text-[#8C8178] text-xs font-light">Quantity: {item.quantity} &bull; ₹{item.price.toLocaleString()} each</p>
                            </div>
                            <span className="font-semibold text-sm text-[#1F1A16]">₹{(item.price * item.quantity).toLocaleString()}</span>
                          </div>
                        ))}
                      </div>

                      <div className="pt-4 border-t border-[#EFE9E0] space-y-3">
                        <OrderTimeline status={order.status} />
                        {(order.courierName || order.trackingNumber) && (
                          <p className="text-xs text-[#1F1A16]">
                            {order.courierName}{order.trackingNumber && <> · Tracking no. <strong className="font-medium">{order.trackingNumber}</strong></>}
                            {order.trackingUrl && <> · <a href={order.trackingUrl} target="_blank" rel="noopener noreferrer" className="underline">Track with courier</a></>}
                          </p>
                        )}
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            )}

            {/* 2. PROFILE DETAILS TAB */}
            {activeTab === 'profile' && (
              <div className="bg-white border border-[#E4DDD2] p-8 md:p-10 space-y-6 shadow-2xs">
                <div>
                  <p className="text-[10px] tracking-[0.25em] uppercase text-[#8C8178] font-medium mb-1">PERSONAL DETAILS</p>
                  <h2 className="font-serif text-2xl md:text-3xl text-[#1F1A16]">Edit Profile Information</h2>
                  <p className="text-xs text-[#666666] mt-1 font-light">Update your account name, contact number, and default contact details.</p>
                </div>

                <form onSubmit={handleProfileSave} className="space-y-5 max-w-xl pt-2">
                  <Input
                    label="Full Name"
                    value={profileForm.name}
                    onChange={e => setProfileForm(f => ({ ...f, name: e.target.value }))}
                  />
                  
                  <Input
                    label="Email Address"
                    type="email"
                    value={profileForm.email}
                    readOnly
                  />
                  
                  <Input
                    label="Phone Number"
                    type="tel"
                    value={profileForm.phone}
                    onChange={e => setProfileForm(f => ({ ...f, phone: e.target.value }))}
                  />


                  <div className="pt-4">
                    <Button type="submit" size="md" className="bg-[#1F1A16] text-white hover:bg-[#3A322B] px-8 py-3.5 text-[11px] tracking-[0.2em]">
                      {saved ? 'Saved Successfully ✓' : 'Save Changes'}
                    </Button>
                  </div>
                </form>
              </div>
            )}

            {/* 3. ADDRESSES TAB */}
            {activeTab === 'addresses' && (
              <div className="space-y-6">
                <div className="bg-white border border-[#E4DDD2] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="font-serif text-2xl text-[#1F1A16]">Saved Delivery Addresses</h2>
                    <p className="text-xs text-[#8C8178] mt-1 font-light">Manage your default shipping destinations for fast checkout.</p>
                  </div>
                </div>

                {savedAddresses.length === 0 ? (
                  <div className="bg-white border border-[#E4DDD2] p-8 text-center">
                    <p className="text-sm text-[#8C8178] font-light">No saved addresses yet. Add one during checkout.</p>
                  </div>
                ) : (
                  <div className="grid sm:grid-cols-2 gap-6">
                    {savedAddresses.map(addr => (
                      <div key={addr.id} className={`bg-white border p-6 space-y-2 relative ${addr.isDefault ? 'border-[#1F1A16]' : 'border-[#E4DDD2]'}`}>
                        {addr.isDefault && (
                          <span className="absolute top-4 right-4 text-[9px] tracking-widest uppercase font-semibold px-2 py-0.5 bg-[#1F1A16] text-white">
                            DEFAULT
                          </span>
                        )}
                        <p className="font-serif text-lg text-[#1F1A16]">{addr.name}</p>
                        <p className="text-xs text-[#555555] font-light leading-relaxed">
                          {addr.addressLine1}{addr.addressLine2 ? `, ${addr.addressLine2}` : ''}
                        </p>
                        <p className="text-xs text-[#555555] font-light">{addr.city}, {addr.state} — {addr.pincode}</p>
                        <p className="text-xs text-[#8C8178] font-light">Phone: {addr.phone}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}


            {/* 5. SECURITY TAB */}
            {activeTab === 'security' && (
              <div className="bg-white border border-[#E4DDD2] p-8 md:p-10 space-y-6 shadow-2xs">
                <div>
                  <h2 className="font-serif text-2xl md:text-3xl text-[#1F1A16]">Security & Account Controls</h2>
                  <p className="text-xs text-[#8C8178] mt-1 font-light">Manage your session and account access.</p>
                </div>

                <div className="border-t border-[#EFE9E0] pt-6">
                  <p className="text-xs text-[#8C8178] font-light">Password changes are not available from the account portal. Please contact support if you need to reset your password.</p>
                </div>

                <div className="border-t border-[#EFE9E0] pt-8 mt-8">
                  <h3 className="font-serif text-lg text-red-600 mb-2">Sign Out of Account</h3>
                  <p className="text-xs text-[#8C8178] mb-4 font-light">
                    Terminates your current session on this browser.
                  </p>
                  <Button variant="outline" onClick={handleLogout} size="sm" className="border-red-600 text-red-600 hover:bg-red-600 hover:text-white">
                    Sign Out Now
                  </Button>
                </div>
              </div>
            )}

          </div>
        </div>
      </div>

      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
    </main>
  );
}
