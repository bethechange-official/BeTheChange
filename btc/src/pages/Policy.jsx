import { Link, NavLink, useParams } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';
import { policies, faqs, fillPolicyText, LAST_UPDATED } from '../content/policies';
import { useStoreSettings } from '../utils/useStoreSettings';
import { useSeo } from '../utils/seo';
import NotFound from './NotFound';

const NAV = [
  { to: '/policies/shipping', label: 'Shipping' },
  { to: '/policies/returns', label: 'Returns & Refunds' },
  { to: '/policies/terms', label: 'Terms' },
  { to: '/policies/privacy', label: 'Privacy' },
  { to: '/faq', label: 'FAQs' },
];

function usePolicyValues() {
  const settings = useStoreSettings();
  return {
    storeName: settings.store.name,
    email: settings.store.email,
    phone: settings.store.phone,
    address: settings.store.address,
    shippingFee: settings.shippingFee ?? 50,
    freeShippingThreshold: settings.freeShippingThreshold ?? 999,
  };
}

function Shell({ title, intro, children }) {
  return (
    <main className="min-h-screen bg-white">
      <div className="max-w-5xl mx-auto px-5 md:px-10 py-14 md:py-20 grid md:grid-cols-[200px_1fr] gap-10">
        <nav aria-label="Policies" className="md:sticky md:top-32 self-start flex md:flex-col gap-1 overflow-x-auto">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => `whitespace-nowrap px-3 py-2 text-[11px] tracking-[0.18em] uppercase ${isActive ? 'bg-[#1F1A16] text-white' : 'text-[#8C8178] hover:text-[#1F1A16]'}`}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
        <article>
          <h1 className="font-serif text-4xl md:text-5xl text-[#1F1A16]">{title}</h1>
          {intro && <p className="mt-3 text-[#8C8178] font-light">{intro}</p>}
          <p className="mt-2 text-[11px] tracking-[0.18em] uppercase text-[#A2785A]">Last updated {LAST_UPDATED}</p>
          <div className="mt-10">{children}</div>
          <p className="mt-12 text-sm text-[#8C8178]">Questions? <Link to="/contact" className="underline text-[#1F1A16]">Contact us</Link>.</p>
        </article>
      </div>
    </main>
  );
}

export function PolicyPage() {
  const { slug } = useParams();
  const values = usePolicyValues();
  const policy = policies[slug];
  useSeo({ title: policy?.title, description: policy ? fillPolicyText(policy.intro, values) : undefined });
  if (!policy) return <NotFound />;
  return (
    <Shell title={policy.title} intro={fillPolicyText(policy.intro, values)}>
      <div className="space-y-9">
        {policy.sections.map((section) => (
          <section key={section.heading}>
            <h2 className="font-serif text-2xl text-[#1F1A16] mb-3">{section.heading}</h2>
            {section.body.map((p, i) => (
              <p key={i} className="text-[15px] leading-relaxed text-[#3A322B] font-light mb-3">{fillPolicyText(p, values)}</p>
            ))}
          </section>
        ))}
      </div>
    </Shell>
  );
}

export function FaqPage() {
  const values = usePolicyValues();
  useSeo({ title: 'FAQs', description: 'Answers about shipping, Cash on Delivery, tracking, returns and your account.' });

  // FAQPage structured data helps search engines show these answers directly.
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: fillPolicyText(f.a, values) } })),
  };

  return (
    <Shell title="Frequently asked questions" intro="Quick answers about orders, delivery and returns.">
      <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>
      <div className="divide-y divide-[#E4DDD2] border-y border-[#E4DDD2]">
        {faqs.map((f) => (
          <details key={f.q} className="group py-5">
            <summary className="flex items-center justify-between gap-4 cursor-pointer list-none font-serif text-xl text-[#1F1A16]">
              {f.q}
              <ChevronDown size={18} className="shrink-0 text-[#8C8178] transition-transform group-open:rotate-180" />
            </summary>
            <p className="mt-3 text-[15px] leading-relaxed text-[#3A322B] font-light">{fillPolicyText(f.a, values)}</p>
          </details>
        ))}
      </div>
    </Shell>
  );
}
