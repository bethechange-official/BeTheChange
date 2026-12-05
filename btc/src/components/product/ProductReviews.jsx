import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Star, BadgeCheck } from 'lucide-react';
import { Stars } from './Stars';
import { Button } from '../ui/Button';
import { useAuth } from '../../context/AuthContext';
import { reviewService } from '../../services/reviewService';

function RatingInput({ value, onChange }) {
  const [hover, setHover] = useState(0);
  return (
    <div className="flex gap-1" role="radiogroup" aria-label="Your rating">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} star${n > 1 ? 's' : ''}`}
          onMouseEnter={() => setHover(n)}
          onMouseLeave={() => setHover(0)}
          onClick={() => onChange(n)}
          className="p-0.5"
        >
          <Star size={24} strokeWidth={1.3} className="text-[#A2785A]" fill={(hover || value) >= n ? '#A2785A' : 'none'} />
        </button>
      ))}
    </div>
  );
}

export function ProductReviews({ productSlug, productName, onSummary }) {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [page, setPage] = useState(1);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState({ rating: 0, title: '', body: '' });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);

  const load = useCallback(async (nextPage = 1) => {
    const response = await reviewService.list(productSlug, nextPage);
    const d = response.data;
    setData(d);
    setPage(nextPage);
    setReviews((prev) => (nextPage === 1 ? d.reviews : [...prev, ...d.reviews]));
    onSummary?.(d.summary);
    if (d.myReview) setForm({ rating: d.myReview.rating, title: d.myReview.title || '', body: d.myReview.body });
  }, [productSlug, onSummary]);

  useEffect(() => { load(1).catch(() => setData({ summary: { average: 0, count: 0, distribution: {} }, reviews: [], totalPages: 1 })); }, [load, user?.id]);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.rating) return setMessage({ ok: false, text: 'Please choose a star rating.' });
    if (form.body.trim().length < 10) return setMessage({ ok: false, text: 'Please write at least 10 characters.' });
    setSaving(true);
    setMessage(null);
    try {
      const response = await reviewService.submit(productSlug, { rating: form.rating, title: form.title.trim() || null, body: form.body.trim() });
      setMessage({ ok: true, text: response.data?.isPublished === false ? 'Review updated. It is currently hidden by our team.' : 'Thank you! Your review is live.' });
      setFormOpen(false);
      await load(1);
    } catch (err) {
      setMessage({ ok: false, text: err.message || 'Could not save your review' });
    } finally {
      setSaving(false);
    }
  };

  if (!data) return null;
  const { summary } = data;

  return (
    <section id="reviews" className="mt-24 pt-16 border-t border-[#EAE6DE] scroll-mt-32">
      <div className="grid md:grid-cols-[280px_1fr] gap-10 md:gap-16">
        <div>
          <p className="text-[10px] tracking-[0.32em] uppercase text-[#A2785A] font-medium mb-3">Reviews</p>
          <h2 className="font-serif text-3xl text-[#1F1A16]">What customers say</h2>
          {summary.count > 0 ? (
            <>
              <div className="mt-5 flex items-end gap-3">
                <span className="font-serif text-5xl text-[#1F1A16] leading-none">{summary.average.toFixed(1)}</span>
                <div className="pb-1">
                  <Stars value={summary.average} size={16} />
                  <p className="text-xs text-[#8C8178] mt-1">{summary.count} review{summary.count === 1 ? '' : 's'}</p>
                </div>
              </div>
              <ul className="mt-5 space-y-1.5">
                {[5, 4, 3, 2, 1].map((stars) => {
                  const n = summary.distribution?.[stars] || 0;
                  return (
                    <li key={stars} className="flex items-center gap-2 text-xs text-[#8C8178]">
                      <span className="w-3">{stars}</span>
                      <span className="flex-1 h-1.5 bg-[#EFE9E0]"><span className="block h-full bg-[#A2785A]" style={{ width: `${summary.count ? (n / summary.count) * 100 : 0}%` }} /></span>
                      <span className="w-6 text-right">{n}</span>
                    </li>
                  );
                })}
              </ul>
            </>
          ) : (
            <p className="mt-4 text-sm text-[#8C8178] font-light">No reviews yet. Be the first to share how {productName} worked for you.</p>
          )}

          <div className="mt-6">
            {user ? (
              <Button variant="outline" size="sm" onClick={() => setFormOpen((o) => !o)}>
                {data.myReview ? 'Edit your review' : 'Write a review'}
              </Button>
            ) : (
              <p className="text-sm text-[#8C8178]"><Link to="/login" className="underline text-[#1F1A16]">Sign in</Link> to write a review.</p>
            )}
          </div>
          {message && <p role="status" className={`mt-3 text-sm ${message.ok ? 'text-emerald-700' : 'text-red-600'}`}>{message.text}</p>}
        </div>

        <div>
          {formOpen && user && (
            <form onSubmit={submit} className="mb-10 p-6 border border-[#E4DDD2] bg-[#F8F5F0] space-y-4" noValidate>
              <RatingInput value={form.rating} onChange={(rating) => setForm((f) => ({ ...f, rating }))} />
              <input
                className="w-full border border-[#E4DDD2] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#1F1A16]"
                placeholder="Headline (optional)"
                maxLength={120}
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              />
              <textarea
                className="w-full border border-[#E4DDD2] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#1F1A16] min-h-28"
                placeholder="How did it work for your skin or hair?"
                maxLength={2000}
                value={form.body}
                onChange={(e) => setForm((f) => ({ ...f, body: e.target.value }))}
              />
              <div className="flex items-center gap-3">
                <Button type="submit" size="sm" disabled={saving}>{saving ? 'Saving…' : 'Submit review'}</Button>
                <button type="button" onClick={() => setFormOpen(false)} className="text-xs text-[#8C8178] underline">Cancel</button>
              </div>
            </form>
          )}

          <ul className="divide-y divide-[#EFE9E0]">
            {reviews.map((r) => (
              <li key={r.id} className="py-6 first:pt-0">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <Stars value={r.rating} size={13} />
                  {r.title && <p className="font-serif text-lg text-[#1F1A16]">{r.title}</p>}
                </div>
                <p className="mt-2 text-[15px] leading-relaxed text-[#3A322B] font-light whitespace-pre-line">{r.body}</p>
                <p className="mt-3 text-xs text-[#8C8178] flex items-center gap-2">
                  {r.authorName} · {new Date(r.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                  {r.isVerifiedPurchase && <span className="inline-flex items-center gap-1 text-emerald-700"><BadgeCheck size={13} /> Verified purchase</span>}
                </p>
              </li>
            ))}
          </ul>
          {page < data.totalPages && (
            <Button variant="ghost" size="sm" className="mt-4" onClick={() => load(page + 1)}>Show more reviews</Button>
          )}
        </div>
      </div>
    </section>
  );
}
