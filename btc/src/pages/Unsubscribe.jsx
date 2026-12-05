import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { newsletterService } from '../services/newsletterService';
import { useSeo } from '../utils/seo';

export default function Unsubscribe() {
  useSeo({ title: 'Unsubscribe', noindex: true });
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const [state, setState] = useState(token ? 'working' : 'invalid');

  useEffect(() => {
    if (!token) return;
    newsletterService.unsubscribe(token).then(() => setState('done')).catch(() => setState('invalid'));
  }, [token]);

  return (
    <main className="min-h-[60vh] bg-white flex items-center justify-center px-5">
      <div className="max-w-md text-center">
        <h1 className="font-serif text-4xl text-[#1F1A16]">
          {state === 'done' ? "You're unsubscribed" : state === 'working' ? 'One moment…' : 'Link not valid'}
        </h1>
        <p className="mt-4 text-sm text-[#8C8178] font-light">
          {state === 'done'
            ? "You won't receive our newsletter any more. Order and account emails are not affected."
            : state === 'working' ? 'Updating your preferences.' : 'This unsubscribe link is invalid or incomplete. Contact us and we will remove you.'}
        </p>
        <Link to="/" className="inline-block mt-8 text-[11px] tracking-[0.2em] uppercase underline text-[#1F1A16]">Back to the store</Link>
      </div>
    </main>
  );
}
