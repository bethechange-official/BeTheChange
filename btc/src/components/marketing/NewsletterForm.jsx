import { useState } from 'react';
import { Link } from 'react-router-dom';
import { newsletterService } from '../../services/newsletterService';
import { trackEvent } from '../../utils/analytics';

export function NewsletterForm() {
  const [email, setEmail] = useState('');
  const [state, setState] = useState({ status: 'idle', message: '' });

  const submit = async (e) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setState({ status: 'error', message: 'Please enter a valid email address.' });
      return;
    }
    setState({ status: 'loading', message: '' });
    try {
      await newsletterService.subscribe(email.trim());
      trackEvent('sign_up', { method: 'newsletter' });
      setEmail('');
      setState({ status: 'done', message: "You're on the list. Thank you!" });
    } catch (err) {
      setState({ status: 'error', message: err.message || 'Could not subscribe right now. Please try again.' });
    }
  };

  return (
    <form onSubmit={submit} className="w-full max-w-md lg:ml-auto" noValidate>
      <p className="text-[10px] tracking-[0.28em] uppercase text-[#C9B8A3] mb-3">Newsletter</p>
      <p className="text-sm text-white/55 font-light mb-4">New launches, rituals and members-only offers. No spam, unsubscribe any time.</p>
      <div className="flex border border-white/30 focus-within:border-[#F8F5F0] transition-colors">
        <label htmlFor="newsletter-email" className="sr-only">Email address</label>
        <input
          id="newsletter-email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Your email"
          className="flex-1 min-w-0 bg-transparent px-4 py-3.5 text-sm text-[#F8F5F0] placeholder:text-white/40 outline-none"
        />
        <button
          type="submit"
          disabled={state.status === 'loading'}
          className="px-5 text-[11px] tracking-[0.22em] uppercase bg-[#F8F5F0] text-[#1F1A16] hover:bg-white disabled:opacity-60"
        >
          {state.status === 'loading' ? '…' : 'Subscribe'}
        </button>
      </div>
      <p role="status" className={`mt-2 text-xs min-h-4 ${state.status === 'error' ? 'text-[#E8A598]' : 'text-[#C9B8A3]'}`}>
        {state.message || <>By subscribing you agree to our <Link to="/policies/privacy" className="underline">Privacy Policy</Link>.</>}
      </p>
    </form>
  );
}
