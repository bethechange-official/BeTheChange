import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { LEGACY_CATEGORY_REDIRECTS } from './utils/categories';
import { lazy, Suspense } from 'react';
import { CartProvider } from './context/CartContext';
import { AuthProvider } from './context/AuthContext';
import { WishlistProvider } from './context/WishlistContext';
import { Header } from './components/layout/Header';
import { Footer } from './components/layout/Footer';
import { initAnalytics, trackPageView } from './utils/analytics';

const Home = lazy(() => import('./pages/Home'));
const Shop = lazy(() => import('./pages/Shop'));
const CategoryPage = lazy(() => import('./pages/CategoryPage'));
const ProductDetails = lazy(() => import('./pages/ProductDetails'));
const Cart = lazy(() => import('./pages/Cart'));
const Checkout = lazy(() => import('./pages/Checkout'));
const OrderSuccess = lazy(() => import('./pages/OrderSuccess'));
const Login = lazy(() => import('./pages/Login'));
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'));
const ResetPassword = lazy(() => import('./pages/ResetPassword'));
const TrackOrder = lazy(() => import('./pages/TrackOrder'));
const Wishlist = lazy(() => import('./pages/Wishlist'));
const Unsubscribe = lazy(() => import('./pages/Unsubscribe'));
const AdminSubscribers = lazy(() => import('./admin/pages/AdminSubscribers'));
const PolicyPage = lazy(() => import('./pages/Policy').then((m) => ({ default: m.PolicyPage })));
const FaqPage = lazy(() => import('./pages/Policy').then((m) => ({ default: m.FaqPage })));
const Register = lazy(() => import('./pages/Register'));
const Account = lazy(() => import('./pages/Account'));
const About = lazy(() => import('./pages/About'));
const Contact = lazy(() => import('./pages/Contact'));
const NotFound = lazy(() => import('./pages/NotFound'));
const ProtectedRoute = lazy(() => import('./admin/components/ProtectedRoute').then((module) => ({ default: module.ProtectedRoute })));
const AdminLogin = lazy(() => import('./admin/pages/AdminLogin'));
const AdminDashboard = lazy(() => import('./admin/pages/AdminDashboard'));
const AdminProducts = lazy(() => import('./admin/pages/AdminProducts'));
const AddProduct = lazy(() => import('./admin/pages/AddProduct'));
const EditProduct = lazy(() => import('./admin/pages/EditProduct'));
const AdminCategories = lazy(() => import('./admin/pages/AdminCategories'));
const AdminCoupons = lazy(() => import('./admin/pages/AdminCoupons'));
const AdminCustomers = lazy(() => import('./admin/pages/AdminCustomers'));
const AdminOrders = lazy(() => import('./admin/pages/AdminOrders'));
const AdminOrderDetails = lazy(() => import('./admin/pages/AdminOrderDetails'));
const AdminSettings = lazy(() => import('./admin/pages/AdminSettings'));
const AdminReviews = lazy(() => import('./admin/pages/AdminReviews'));
const AdminSliders = lazy(() => import('./admin/pages/AdminSliders'));

function AppContent() {
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith('/admin');
  const isAuthRoute = location.pathname === '/login' || location.pathname === '/register';
  const hideLayout = isAdminRoute || isAuthRoute;

  // Analytics (only when configured) on storefront pages; never on admin pages.
  useEffect(() => {
    if (isAdminRoute) return;
    initAnalytics();
    // Let the page set its title first.
    const t = setTimeout(() => trackPageView(location.pathname + location.search), 0);
    return () => clearTimeout(t);
  }, [location.pathname, location.search, isAdminRoute]);

  return (
    <>
      {!hideLayout && <Header />}
      
      <Suspense fallback={<main className="min-h-screen flex items-center justify-center">Loading…</main>}>
      <Routes>
        {/* Customer Routes */}
        <Route path="/" element={<Home />} />
        <Route path="/shop" element={<Shop />} />
        <Route path="/category/:category" element={<CategoryPage />} />
        {Object.entries(LEGACY_CATEGORY_REDIRECTS).map(([from, to]) => (
          <Route key={from} path={`/category/${from}`} element={<Navigate to={`/category/${to}`} replace />} />
        ))}
        <Route path="/product/:id" element={<ProductDetails />} />
        <Route path="/cart" element={<Cart />} />
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/order-success" element={<OrderSuccess />} />
        <Route path="/login" element={<Login />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/track-order" element={<TrackOrder />} />
        <Route path="/wishlist" element={<Wishlist />} />
        <Route path="/unsubscribe" element={<Unsubscribe />} />
        <Route path="/policies/:slug" element={<PolicyPage />} />
        <Route path="/faq" element={<FaqPage />} />
        <Route path="/register" element={<Register />} />
        <Route path="/account" element={<Account />} />
        <Route path="/about" element={<About />} />
        <Route path="/contact" element={<Contact />} />

        {/* Admin Routes */}
        <Route path="/admin/login" element={<AdminLogin />} />
        
        <Route element={<ProtectedRoute />}>
          <Route path="/admin/dashboard" element={<AdminDashboard />} />
          <Route path="/admin/products" element={<AdminProducts />} />
          <Route path="/admin/products/add" element={<AddProduct />} />
          <Route path="/admin/products/edit/:id" element={<EditProduct />} />
          <Route path="/admin/categories" element={<AdminCategories />} />
          <Route path="/admin/coupons" element={<AdminCoupons />} />
          <Route path="/admin/customers" element={<AdminCustomers />} />
          <Route path="/admin/orders" element={<AdminOrders />} />
          <Route path="/admin/orders/:id" element={<AdminOrderDetails />} />
          <Route path="/admin/sliders" element={<AdminSliders />} />
          <Route path="/admin/reviews" element={<AdminReviews />} />
          <Route path="/admin/subscribers" element={<AdminSubscribers />} />
          <Route path="/admin/settings" element={<AdminSettings />} />
        </Route>

        {/* 404 Catch All */}
        <Route path="*" element={<NotFound />} />
      </Routes>
      </Suspense>

      {!hideLayout && <Footer />}
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <WishlistProvider>
            <AppContent />
          </WishlistProvider>
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
