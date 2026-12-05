import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from './AuthContext';
import { wishlistService } from '../services/wishlistService';
import { trackEvent } from '../utils/analytics';

const WishlistContext = createContext(null);
const STORAGE_KEY = 'btc_wishlist';

const readLocal = () => {
  try {
    const ids = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    return Array.isArray(ids) ? ids.filter((id) => typeof id === 'string').slice(0, 200) : [];
  } catch {
    return [];
  }
};
const writeLocal = (ids) => {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(ids)); } catch { /* storage unavailable */ }
};

/**
 * Signed in: the wishlist lives on the account. Signed out: it is kept in this browser, and merged into the
 * account the next time the customer signs in.
 */
export function WishlistProvider({ children }) {
  const { user, loading: authLoading } = useAuth();
  const [ids, setIds] = useState(readLocal);
  const idsRef = useRef(ids);
  useEffect(() => { idsRef.current = ids; }, [ids]);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setIds(readLocal());
      return;
    }
    const local = readLocal();
    const request = local.length ? wishlistService.merge(local) : wishlistService.getWishlist();
    request
      .then((r) => {
        setIds(r.data?.productIds || []);
        if (local.length) writeLocal([]);
      })
      .catch(() => undefined);
  }, [user, authLoading]);

  const has = useCallback((productId) => ids.includes(productId), [ids]);

  /** Adds or removes a product; returns true when it is now saved. */
  const toggle = useCallback(async (productId) => {
    const previous = idsRef.current;
    const saved = previous.includes(productId);
    const next = saved ? previous.filter((id) => id !== productId) : [productId, ...previous];
    idsRef.current = next;
    setIds(next);
    if (!saved) trackEvent('add_to_wishlist', { items: [{ item_id: productId }] });
    if (!user) {
      writeLocal(next);
      return !saved;
    }
    try {
      if (saved) await wishlistService.remove(productId);
      else await wishlistService.add(productId);
    } catch (error) {
      idsRef.current = previous;
      setIds(previous); // undo the optimistic change
      throw error;
    }
    return !saved;
  }, [user]);

  const loadProducts = useCallback(async () => {
    if (user) return (await wishlistService.getWishlist()).data?.products || [];
    const local = readLocal();
    if (!local.length) return [];
    return (await wishlistService.getProductsByIds(local)).data?.products || [];
  }, [user]);

  const value = useMemo(() => ({ ids, count: ids.length, has, toggle, loadProducts }), [ids, has, toggle, loadProducts]);
  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}

export const useWishlist = () => useContext(WishlistContext);
