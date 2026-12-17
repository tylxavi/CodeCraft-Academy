import { useEffect, useState } from 'react';
import PaystackPop from '@paystack/inline-js';
import { Link } from '@/lib/router';
import { supabase, formatPrice, type Course } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { Modal } from '@/components/ui';
import { Check, Sparkles, ShieldCheck, CreditCard, GraduationCap, ArrowRight } from 'lucide-react';

// Exchange rate used to convert catalog USD prices to KES for Paystack
const USD_TO_KES = 130;

const toKes = (usdCents: number) => Math.round((usdCents / 100) * USD_TO_KES);

const PLANS = [
  {
    id: 'subscription-monthly' as const,
    name: 'All-Access Monthly',
    price: 1900,
    cadence: 'per month',
    blurb: 'Everything, month to month. Cancel anytime.',
    perks: ['Every course and track', 'All sandbox labs & quizzes', 'Progress tracking + certificates', 'Cancel anytime'],
    plan: 'monthly' as const,
  },
  {
    id: 'subscription-annual' as const,
    name: 'All-Access Annual',
    price: 14900,
    cadence: 'per year',
    blurb: 'Two months free versus monthly. Best value.',
    perks: ['Everything in Monthly', 'Save $79 a year', 'Priority code review queue', 'Early access to new tracks'],
    plan: 'annual' as const,
    highlight: true,
  },
];

export function PricingPage() {
  const { userId } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [checkout, setCheckout] = useState<{ kind: 'course' | 'subscription'; course?: Course; plan?: 'monthly' | 'annual'; amount: number; title: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    supabase.from('courses').select('*').eq('published', true).eq('is_free', false).order('price_cents').then(({ data }) => setCourses(data ?? []));
  }, []);

  const pay = async () => {
    if (!userId || !checkout) return;
    const publicKey = import.meta.env.VITE_PAYSTACK_PUBLIC_KEY;
    if (!publicKey) {
      setError('Paystack public key is missing in .env (VITE_PAYSTACK_PUBLIC_KEY).');
      return;
    }

    setBusy(true);
    setError(null);

    const { data: userData } = await supabase.auth.getUser();
    const email = userData.user?.email;
    if (!email) {
      setBusy(false);
      setError('Could not find your account email.');
      return;
    }

    const kesAmount = toKes(checkout.amount);
    const reference = `CCA-${Date.now()}-${Math.floor(Math.random() * 10000)}`;

    const { data: order, error: orderError } = await supabase
      .from('orders')
      .insert({
        kind: checkout.kind,
        amount_cents: kesAmount * 100,
        currency: 'kes',
        provider: 'paystack',
        provider_ref: reference,
        status: 'pending',
        course_id: checkout.course?.id ?? null,
        plan: checkout.plan ?? null,
      })
      .select()
      .maybeSingle();

    if (orderError || !order) {
      setBusy(false);
      setError('We could not start the checkout. Please try again.');
      return;
    }

    const popup = new PaystackPop();
    popup.newTransaction({
      key: publicKey,
      email,
      amount: kesAmount * 100,
      currency: 'KES',
      reference,
      onSuccess: (transaction: { reference: string }) => {
        (async () => {
          const { data: verifyRes, error: verifyErr } = await supabase.functions.invoke('verify-paystack', {
            body: { reference: transaction.reference, orderId: order.id },
          });
          setBusy(false);
          if (verifyErr || !verifyRes?.success) {
            setError('Payment received, but verification failed. Contact support with ref: ' + transaction.reference);
            return;
          }
          setDone(true);
        })();
      },
      onCancel: () => {
        setBusy(false);
      },
    });
  };

  const closeCheckout = () => {
    setCheckout(null);
    setDone(false);
    setError(null);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <div className="mx-auto max-w-2xl text-center">
        <span className="badge bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300"><Sparkles size={13} /> Simple, honest pricing</span>
        <h1 className="mt-4 text-4xl font-extrabold tracking-tight sm:text-5xl">Invest in the skill that compounds</h1>
        <p className="mt-4 text-slate-600 dark:text-slate-300">Buy a single course, or unlock the entire library. Every paid option includes all sandbox labs, quizzes, and certificates.</p>
      </div>

      <div className="mx-auto mt-12 grid max-w-4xl gap-6 lg:grid-cols-2">
        {PLANS.map((p) => (
          <div key={p.id} className={`card relative p-8 ${p.highlight ? 'border-2 border-teal-600 shadow-lg shadow-teal-600/10' : ''}`}>
            {p.highlight && (
              <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-teal-600 px-3 py-1 text-xs font-bold text-white">Best value</span>
            )}
            <h3 className="text-lg font-bold">{p.name}</h3>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{p.blurb}</p>
            <p className="mt-5">
              <span className="text-4xl font-extrabold">{formatPrice(p.price)}</span>
              <span className="ml-1.5 text-sm text-slate-500 dark:text-slate-400">{p.cadence}</span>
            </p>
            <p className="mt-1 text-xs text-slate-400">Billed as KES {toKes(p.price).toLocaleString()}</p>
            <ul className="mt-6 space-y-2.5 text-sm">
              {p.perks.map((perk) => (
                <li key={perk} className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                  <Check size={15} className="shrink-0 text-teal-500" /> {perk}
                </li>
              ))}
            </ul>
            <button
              className={`mt-8 w-full ${p.highlight ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => {
                if (!userId) { window.location.hash = '/signin'; return; }
                setCheckout({ kind: 'subscription', plan: p.plan, amount: p.price, title: p.name });
              }}
            >
              {userId ? `Choose ${p.name.split(' ')[2] ?? ''}`.trim() : 'Sign in to subscribe'}
            </button>
          </div>
        ))}
      </div>

      <div className="mx-auto mt-16 max-w-4xl">
        <h2 className="text-center text-2xl font-extrabold tracking-tight">Or buy a single course</h2>
        <p className="mt-2 text-center text-sm text-slate-500 dark:text-slate-400">One-time payment, lifetime access, free preview included.</p>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((c) => (
            <div key={c.id} className="card flex flex-col p-5">
              <h3 className="font-bold">{c.title}</h3>
              <p className="mt-1 line-clamp-2 flex-1 text-sm text-slate-500 dark:text-slate-400">{c.summary}</p>
              <div className="mt-4 flex items-center justify-between">
                <div>
                  <span className="text-lg font-extrabold">{formatPrice(c.price_cents)}</span>
                  <span className="block text-[11px] text-slate-400">KES {toKes(c.price_cents).toLocaleString()}</span>
                </div>
                <button
                  className="btn-primary !px-4 !py-1.5 text-xs"
                  onClick={() => userId && setCheckout({ kind: 'course', course: c, amount: c.price_cents, title: c.title })}
                >
                  {userId ? 'Buy now' : <Link to="/courses" className="text-white">Preview free</Link>}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="mx-auto mt-16 max-w-3xl">
        <div className="card flex flex-col items-center gap-4 p-8 text-center sm:flex-row sm:text-left">
          <span className="rounded-2xl bg-teal-50 p-4 text-teal-600 dark:bg-teal-950/60 dark:text-teal-300"><GraduationCap size={26} /></span>
          <div className="flex-1">
            <h3 className="text-lg font-bold">Want a human? Book 1-on-1 mentorship</h3>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">Live sessions and personalized code reviews, priced per session.</p>
          </div>
          <Link to="/mentorship" className="btn-secondary shrink-0">
            See sessions <ArrowRight size={15} />
          </Link>
        </div>
      </div>

      <div className="mx-auto mt-12 flex max-w-3xl items-center justify-center gap-6 text-xs text-slate-400">
        <span className="inline-flex items-center gap-1.5"><ShieldCheck size={14} /> Secure Paystack checkout</span>
        <span className="inline-flex items-center gap-1.5"><CreditCard size={14} /> M-Pesa, Airtel Money & Cards</span>
      </div>

      {/* Checkout modal */}
      <Modal open={checkout !== null} onClose={closeCheckout} title={done ? 'Payment complete' : `Checkout — ${checkout?.title ?? ''}`}>
        {done ? (
          <div className="space-y-4 text-center">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-500 dark:bg-emerald-950/60">
              <Check size={28} />
            </span>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              {checkout?.kind === 'subscription'
                ? 'All-access is active. Every course, lab, and certificate is unlocked.'
                : 'Purchase complete. The full course is unlocked in your account.'}
            </p>
            <Link to="/courses" className="btn-primary w-full" onClick={closeCheckout}>
              Start learning <ArrowRight size={15} />
            </Link>
          </div>
        ) : checkout ? (
          <div className="space-y-5">
            <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3 dark:bg-slate-800/60">
              <span className="text-sm font-medium">{checkout.title}</span>
              <div className="text-right">
                <span className="block font-extrabold">KES {toKes(checkout.amount).toLocaleString()}</span>
                <span className="text-xs text-slate-400">({formatPrice(checkout.amount)})</span>
              </div>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Pay securely via Paystack using <strong>M-Pesa</strong>, <strong>Airtel Money</strong>, or <strong>Visa / Mastercard</strong>.
            </p>
            {error && <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">{error}</p>}
            <button className="btn-primary w-full" onClick={pay} disabled={busy}>
              {busy ? 'Opening Paystack…' : `Pay KES ${toKes(checkout.amount).toLocaleString()}`}
            </button>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
