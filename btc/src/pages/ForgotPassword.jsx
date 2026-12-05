import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, ArrowLeft } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { authService } from '../services/authService';
import { useSeo } from '../utils/seo';

export default function ForgotPassword() {
  useSeo({ title: 'Forgot password', noindex: true });
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError('Enter a valid email address');
    setLoading(true);
    setError('');
    try {
      await authService.forgotPassword(email.trim());
      setSent(true);
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-[70vh] bg-white flex items-center justify-center px-5 py-16">
      <div className="w-full max-w-md">
        <Link to="/login" className="inline-flex items-center gap-2 text-[11px] tracking-[0.2em] uppercase text-[#8C8178] hover:text-[#1F1A16] mb-8">
          <ArrowLeft size={14} /> Back to sign in
        </Link>
        <h1 className="font-serif text-4xl text-[#1F1A16]">Forgot your password?</h1>
        {sent ? (
          <div className="mt-6 p-5 border border-[#E4DDD2] bg-[#F8F5F0] text-sm text-[#1F1A16] leading-relaxed">
            If an account exists for <strong>{email.trim()}</strong>, we've emailed a link to set a new password.
            It expires in 30 minutes. Check your spam folder if it doesn't arrive.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
            <p className="text-sm text-[#8C8178] font-light">Enter the email you use with us and we'll send you a reset link.</p>
            <label className="block">
              <span className="text-[11px] tracking-[0.2em] uppercase text-[#1F1A16]">Email</span>
              <div className="mt-2 relative">
                <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8C8178]" />
                <input
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full border border-[#E4DDD2] pl-10 pr-3 py-3 text-sm outline-none focus:border-[#1F1A16]"
                  placeholder="you@example.com"
                />
              </div>
            </label>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <Button type="submit" className="w-full" disabled={loading}>{loading ? 'Sending…' : 'Send reset link'}</Button>
          </form>
        )}
      </div>
    </main>
  );
}
