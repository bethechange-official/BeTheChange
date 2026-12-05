import { Star } from 'lucide-react';

/** Read-only star rating; supports halves by clipping a filled star over an empty one. */
export function Stars({ value = 0, size = 14, className = '' }) {
  return (
    <span className={`inline-flex items-center gap-0.5 ${className}`} role="img" aria-label={`Rated ${Number(value).toFixed(1)} out of 5`}>
      {[1, 2, 3, 4, 5].map((i) => {
        const fill = Math.max(0, Math.min(1, value - (i - 1)));
        return (
          <span key={i} className="relative inline-block" style={{ width: size, height: size }}>
            <Star size={size} strokeWidth={1.4} className="absolute inset-0 text-[#C9B8A3]" />
            {fill > 0 && (
              <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
                <Star size={size} strokeWidth={1.4} className="text-[#A2785A]" fill="#A2785A" />
              </span>
            )}
          </span>
        );
      })}
    </span>
  );
}
