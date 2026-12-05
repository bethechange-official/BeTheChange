import { Check, X } from 'lucide-react';

const STEPS = [
  { key: 'PENDING', label: 'Placed' },
  { key: 'CONFIRMED', label: 'Confirmed' },
  { key: 'PROCESSING', label: 'Packed' },
  { key: 'SHIPPED', label: 'Shipped' },
  { key: 'DELIVERED', label: 'Delivered' },
];

export const ORDER_STATUS_TEXT = {
  PENDING: 'Order placed',
  CONFIRMED: 'Confirmed',
  PROCESSING: 'Being packed',
  SHIPPED: 'On its way',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
  REFUNDED: 'Refunded',
};

/** Progress bar from placed to delivered; cancelled/refunded orders show a single closed state instead. */
export function OrderTimeline({ status, compact = false }) {
  if (status === 'CANCELLED' || status === 'REFUNDED') {
    return (
      <div className="flex items-center gap-2 text-sm text-[#8C4A3A]">
        <span className="w-6 h-6 rounded-full bg-[#F3E3DE] flex items-center justify-center"><X size={13} /></span>
        {ORDER_STATUS_TEXT[status]}
      </div>
    );
  }
  const current = Math.max(0, STEPS.findIndex((s) => s.key === status));
  return (
    <ol className="flex items-start w-full" aria-label={`Order status: ${ORDER_STATUS_TEXT[status] || status}`}>
      {STEPS.map((step, i) => {
        const done = i <= current;
        return (
          <li key={step.key} className="flex-1 flex flex-col items-center relative" aria-current={i === current ? 'step' : undefined}>
            {i > 0 && (
              <span className={`absolute top-3 right-1/2 w-full h-px ${i <= current ? 'bg-[#1F1A16]' : 'bg-[#E4DDD2]'}`} aria-hidden="true" />
            )}
            <span className={`relative z-10 w-6 h-6 rounded-full flex items-center justify-center border ${done ? 'bg-[#1F1A16] border-[#1F1A16] text-white' : 'bg-white border-[#E4DDD2] text-[#C9BFB3]'}`}>
              {done ? <Check size={12} strokeWidth={2} /> : <span className="w-1.5 h-1.5 rounded-full bg-current" />}
            </span>
            {!compact && (
              <span className={`mt-2 text-[9px] sm:text-[10px] tracking-[0.16em] uppercase text-center ${done ? 'text-[#1F1A16]' : 'text-[#8C8178]'}`}>{step.label}</span>
            )}
          </li>
        );
      })}
    </ol>
  );
}
