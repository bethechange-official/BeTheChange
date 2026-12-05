import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { authService } from '../services/authService';
import { useSeo } from '../utils/seo';

export default function ResetPassword() {
  useSeo({ title: 'Set a new password', noindex: true });
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (password.length < 8) return setError('Password must be at least 8 characters');
    if (password !== confirm) return setError('The passwords do not match');
    setLoading(true);
    setError('');
    try {
      await authService.resetPassword(token, password);
      setDone(true);
    } catch (err) {
      setError(err.message || 'This reset link is invalid or has expired.');
    } finally {
      setLoading(false);
    }
  };

  const input = 'w-full border border-[#E4DDD2] pl-10 pr-3 py-3 text-sm outline-none focus:border-[#1F1A16]';

  return (
    <main className="min-h-[70vh] bg-white flex items-center justify-center px-5 py-16">
      <div className="w-full max-w-md">
        <h1 className="font-serif text-4xl text-[#1F1A16]">Set a new password</h1>
        {!token ? (
          <p className="mt-6 text-sm text-[#8C8178]">This link is incomplete. <Link to="/forgot-password" className="underline text-[#1F1A16]">Request a new reset link</Link>.</p>
        ) : done ? (
          <div className="mt-6 space-y-5">
            <p className="text-sm text-[#1F1A16]">Your password has been updated. You've been signed out everywhere else.</p>
            <Button as={Link} to="/login" className="w-full">Sign in</Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
            {[['New password', password, setPassword, 'new-password'], ['Confirm new password', confirm, setConfirm, 'new-password']].map(([label, value, setter, auto]) => (
              <label key={label} className="block">
                <span className="text-[11px] tracking-[0.2em] uppercase text-[#1F1A16]">{label}</span>
                <div className="mt-2 relative">
                  <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8C8178]" />
                  <input type="password" autoComplete={auto} value={value} onChange={(e) => setter(e.target.value)} className={input} />
                </div>
              </label>
            ))}
            {error && (
              <p className="text-sm text-red-600">
                {error} {/expired|invalid/i.test(error) && <Link to="/forgot-password" className="underline">Request a new link</Link>}
              </p>
            )}
            <Button type="submit" className="w-full" disabled={loading}>{loading ? 'Saving…' : 'Update password'}</Button>
          </form>
        )}
      </div>
    </main>
  );
}
