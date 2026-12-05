import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { ProductCard } from '../components/product/ProductCard';
import { Button } from '../components/ui/Button';
import { Toast } from '../components/ui/Toast';
import { useWishlist } from '../context/WishlistContext';
import { useAuth } from '../context/AuthContext';
import { useSeo } from '../utils/seo';

export default function Wishlist() {
  useSeo({ title: 'Wishlist', noindex: true });
  const { ids, loadProducts } = useWishlist();
  const { user } = useAuth();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    let active = true;
    loadProducts()
      .then((list) => { if (active) setProducts(list); })
      .catch(() => { if (active) setProducts([]); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [loadProducts]);

  // Removing a heart on this page hides the product straight away.
  const visible = products.filter((p) => ids.includes(p.id));

  return (
    <main className="min-h-[70vh] bg-white">
      <div className="max-w-[1480px] mx-auto px-5 md:px-10 py-14 md:py-20">
        <p className="text-[10px] tracking-[0.32em] uppercase text-[#A2785A] font-medium mb-4">Saved for later</p>
        <h1 className="font-serif text-4xl md:text-5xl text-[#1F1A16]">Your wishlist</h1>
        {!user && (
          <p className="mt-3 text-sm text-[#8C8178] font-light">
            Saved in this browser. <Link to="/login" className="underline text-[#1F1A16]">Sign in</Link> to keep your wishlist on every device.
          </p>
        )}

        {loading ? (
          <p className="mt-12 text-sm text-[#8C8178]">Loading…</p>
        ) : visible.length === 0 ? (
          <div className="mt-14 text-center max-w-sm mx-auto">
            <Heart size={28} strokeWidth={1.2} className="mx-auto text-[#A2785A]" />
            <p className="mt-4 font-serif text-2xl text-[#1F1A16]">Nothing saved yet</p>
            <p className="mt-2 text-sm text-[#8C8178] font-light">Tap the heart on any product to save it here.</p>
            <Button as={Link} to="/shop" className="mt-6">Explore the shop</Button>
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-10 md:gap-x-6">
            {visible.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onAddToCart={(r) => setToast(r?.success ? `${product.name} added to bag` : r?.message || 'Could not add to bag')}
              />
            ))}
          </div>
        )}
      </div>
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
    </main>
  );
}
