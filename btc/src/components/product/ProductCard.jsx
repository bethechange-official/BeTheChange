import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Heart, Minus, Plus, Trash2 } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import { Stars } from './Stars';

export function ProductCard({ product, onAddToCart }) {
  const [hovered, setHovered] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const { items, addToCart, updateQuantity, removeFromCart } = useCart();
  const wishlist = useWishlist();
  const wishlisted = wishlist?.has(product.id) ?? false;

  const navigate = useNavigate();
  const soldOut = product.stock <= 0;
  const href = `/product/${product.slug || product.id}`;
  // Products with options (size, shade…) are added from their page, where the option is chosen.
  const hasOptions = product.variants?.length > 0;
  const cartLines = items.filter(item => item.id === product.id);
  const cartLine = cartLines[cartLines.length - 1];
  const quantity = cartLines.reduce((sum, item) => sum + item.qty, 0);
  const prices = hasOptions ? product.variants.map((v) => Number(v.price)) : [];
  const priceVaries = hasOptions && Math.min(...prices) !== Math.max(...prices);

  const changeQuantity = async (action) => {
    if (updating) return;
    if (hasOptions && action === 'increase') { navigate(href); return; }
    if (soldOut && action === 'increase') return;
    setUpdating(true);
    try {
      let result;
      if (action === 'remove') {
        result = { success: true };
        for (const line of cartLines) {
          result = await removeFromCart(line.cartItemId);
          if (!result.success) break;
        }
      } else {
        result = action === 'decrease'
          ? await updateQuantity(cartLine.cartItemId, cartLine.qty - 1)
          : quantity === 0
            ? await addToCart(product, 1)
            : await updateQuantity(cartLine.cartItemId, cartLine.qty + 1);
      }
      onAddToCart?.(result);
    } finally {
      setUpdating(false);
    }
  };

  const discount = product.originalPrice
    ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
    : 0;

  // benefits arrives from the API as a newline-separated string
  const firstBenefit = typeof product.benefits === 'string'
    ? product.benefits.split('\n')[0]
    : product.benefits?.[0];
  const subtext = product.shortDescription || firstBenefit || product.category;

  const badge = soldOut ? 'Sold out' : product.isFeatured || product.featured ? 'Bestseller' : discount > 0 ? `${discount}% off` : null;

  return (
    <div
      className="group relative flex flex-col h-full"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* IMAGE */}
      <div className="relative overflow-hidden bg-[#EFE9E0] aspect-[4/5]">
        <Link to={href} className="block w-full h-full">
        {product.images?.[0] && !imgFailed ? (
          <img
            onError={() => setImgFailed(true)}
            src={hovered && product.images[1] ? product.images[1] : product.images[0]}
            alt={product.name}
            loading="lazy"
            className={`w-full h-full object-cover transition-transform duration-[1.2s] ease-out group-hover:scale-[1.04] ${soldOut ? 'opacity-60 grayscale-[30%]' : ''}`}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center p-6 text-center font-serif italic text-xl text-[#8C8178]">{product.name}</div>
        )}

        {badge && (
          <span className={`absolute top-3 left-3 text-[9px] font-medium tracking-[0.2em] uppercase px-2.5 py-1 ${soldOut ? 'bg-white text-[#8C8178]' : 'bg-[#F8F5F0]/90 backdrop-blur-sm text-[#1F1A16]'}`}>
            {badge}
          </span>
        )}
        </Link>

        <button
          onClick={() => { wishlist?.toggle(product.id).catch(() => undefined); }}
          className="absolute top-3 right-3 w-8 h-8 rounded-full flex items-center justify-center bg-[#F8F5F0]/80 backdrop-blur-sm text-[#1F1A16] transition-all duration-300 hover:bg-white sm:opacity-0 sm:group-hover:opacity-100"
          aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
        >
          <Heart size={13} strokeWidth={1.5} fill={wishlisted ? '#1F1A16' : 'none'} />
        </button>

        {/* Cart controls stay available even before the product is added. */}
        {!soldOut && (
          <div className="hidden sm:flex absolute inset-x-3 bottom-3 items-center justify-between bg-[#1F1A16]/95 backdrop-blur-sm text-[#F8F5F0] px-2 py-1 translate-y-[calc(100%+12px)] group-hover:translate-y-0 group-focus-within:translate-y-0 transition-transform duration-500 ease-[cubic-bezier(.22,1,.36,1)]" aria-label={`${product.name} bag controls`}>
            <button type="button" onClick={() => changeQuantity('decrease')} disabled={updating || quantity === 0} aria-label={`Decrease ${product.name} quantity`} className="p-2 disabled:opacity-30"><Minus size={16} /></button>
            <span aria-live="polite" className="text-sm tabular-nums">{quantity}</span>
            <button type="button" onClick={() => changeQuantity('increase')} disabled={updating || (!hasOptions && quantity >= Math.min(product.stock, 99))} aria-label={`Increase ${product.name} quantity`} className="p-2 disabled:opacity-30"><Plus size={16} /></button>
            <button type="button" onClick={() => changeQuantity('remove')} disabled={updating || quantity === 0} aria-label={`Remove ${product.name} from bag`} className="p-2 disabled:opacity-30"><Trash2 size={16} /></button>
          </div>
        )}
      </div>

      {/* DETAILS */}
      <div className="flex flex-col flex-1 pt-4">
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <p className="text-[9px] sm:text-[10px] tracking-[0.24em] uppercase text-[#A2785A] font-medium truncate">{product.category}</p>
          {product.size && <p className="text-[10px] text-[#8C8178] font-light shrink-0">{product.size}</p>}
        </div>

        <Link to={href} className="block">
          <h3 className="font-serif text-[17px] sm:text-xl text-[#1F1A16] leading-snug line-clamp-2 transition-colors group-hover:text-[#A2785A]">
            {product.name}
          </h3>
        </Link>

        <p className="text-[11px] sm:text-xs text-[#8C8178] font-light line-clamp-1 mt-1">{subtext}</p>
        {product.ratingCount > 0 && (
          <p className="flex items-center gap-1.5 mt-1.5 text-[10px] text-[#8C8178]">
            <Stars value={Number(product.ratingAverage)} size={11} /> ({product.ratingCount})
          </p>
        )}

        <div className="flex items-end justify-between mt-auto pt-3">
          <div className="flex items-baseline gap-2">
            <span className="text-sm sm:text-[15px] font-medium text-[#1F1A16]">{priceVaries ? 'From ' : ''}₹{product.price.toLocaleString('en-IN')}</span>
            {product.originalPrice > product.price && (
              <span className="text-[11px] sm:text-xs text-[#8C8178] line-through font-light">₹{product.originalPrice.toLocaleString('en-IN')}</span>
            )}
          </div>

          <div className="sm:hidden flex items-center gap-0.5" aria-label={`${product.name} bag controls`}>
            <button type="button" onClick={() => changeQuantity('decrease')} disabled={updating || quantity === 0} aria-label={`Decrease ${product.name} quantity`} className="p-1 disabled:opacity-30"><Minus size={14} /></button>
            <span aria-live="polite" className="min-w-4 text-center text-sm tabular-nums">{quantity}</span>
            <button type="button" onClick={() => changeQuantity('increase')} disabled={updating || soldOut || (!hasOptions && quantity >= Math.min(product.stock, 99))} aria-label={`Increase ${product.name} quantity`} className="p-1 disabled:opacity-30"><Plus size={14} /></button>
            <button type="button" onClick={() => changeQuantity('remove')} disabled={updating || quantity === 0} aria-label={`Remove ${product.name} from bag`} className="p-1 disabled:opacity-30"><Trash2 size={14} /></button>
          </div>
        </div>
      </div>
    </div>
  );
}
