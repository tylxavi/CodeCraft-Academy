import { useEffect, useState } from 'react';
import { useRouter } from '@/lib/router';
import { supabase, formatPrice, type MentorSlot } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { Modal, Spinner, EmptyState } from '@/components/ui';
import { CalendarClock, Video, MessageSquareCode, Check, ArrowRight, Clock } from 'lucide-react';

export function MentorshipPage() {
  const { userId } = useAuth();
  const { navigate } = useRouter();
  const [slots, setSlots] = useState<MentorSlot[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<MentorSlot | null>(null);
  const [topic, setTopic] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const loadSlots = async () => {
    const { data } = await supabase.from('mentor_slots').select('*').eq('is_booked', false).gte('starts_at', new Date().toISOString()).order('starts_at');
    setSlots(data ?? []);
    setLoading(false);
  };

  useEffect(() => {
    loadSlots();
  }, []);

  const book = async () => {
    if (!userId || !selected) return;
    setBusy(true);
    setError(null);
    const { error: orderError } = await supabase.from('orders').insert({
      kind: 'mentorship',
      amount_cents: selected.price_cents,
      provider: 'demo',
      status: 'paid',
      paid_at: new Date().toISOString(),
    });
    if (orderError) {
      setBusy(false);
      setError('We could not record the booking. Please try again.');
      return;
    }
    const { error: bookError } = await supabase.from('mentor_bookings').insert({ slot_id: selected.id, topic });
    if (bookError) {
      setBusy(false);
      setError('That session was just taken. Please pick another time.');
      await loadSlots();
      return;
    }
    await supabase.from('mentor_slots').update({ is_booked: true }).eq('id', selected.id);
    setBusy(false);
    setDone(true);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <div className="mx-auto max-w-2xl text-center">
        <span className="badge bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300"><Video size={13} /> 1-on-1 mentorship</span>
        <h1 className="mt-4 text-4xl font-extrabold tracking-tight sm:text-5xl">Code with a mentor, not just a video</h1>
        <p className="mt-4 text-slate-600 dark:text-slate-300">Book a live session for architecture reviews, debugging help, career roadmaps, or interview prep. Video call, screen sharing, and a follow-up summary included.</p>
      </div>

      <div className="mx-auto mt-12 grid max-w-4xl gap-5 sm:grid-cols-3">
        {[
          { icon: CalendarClock, title: 'Pick a slot', body: 'Choose any open time that suits your timezone.' },
          { icon: MessageSquareCode, title: 'Bring your code', body: 'Share a repo, a bug, or a plan — the hour is yours.' },
          { icon: Check, title: 'Leave with next steps', body: 'A written action plan follows every session.' },
        ].map((s) => (
          <div key={s.title} className="card p-6 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-teal-600 dark:bg-teal-950/60 dark:text-teal-300"><s.icon size={22} /></span>
            <h3 className="mt-3 font-bold">{s.title}</h3>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{s.body}</p>
          </div>
        ))}
      </div>

      <div className="mx-auto mt-14 max-w-3xl">
        <h2 className="text-2xl font-extrabold tracking-tight">Open sessions</h2>
        {loading ? (
          <Spinner label="Loading available sessions…" />
        ) : slots.length === 0 ? (
          <div className="mt-6">
            <EmptyState icon={<CalendarClock size={24} />} title="No open sessions right now" body="New time slots are posted regularly — check back soon." />
          </div>
        ) : (
          <div className="mt-6 space-y-3">
            {slots.map((slot) => (
              <div key={slot.id} className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-bold">
                    {new Date(slot.starts_at).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}
                    <span className="ml-2 text-sm font-medium text-slate-500 dark:text-slate-400">
                      {new Date(slot.starts_at).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}
                    </span>
                  </p>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{slot.focus}</p>
                  <p className="mt-1 flex items-center gap-1 text-xs text-slate-400">
                    <Clock size={12} /> {slot.duration_minutes} minutes
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-lg font-extrabold">{formatPrice(slot.price_cents)}</span>
                  <button
                    className="btn-primary !px-4 !py-2 text-xs"
                    onClick={() => {
                      if (!userId) { navigate('/pricing'); return; }
                      setSelected(slot);
                      setDone(false);
                    }}
                  >
                    Book session <ArrowRight size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal open={selected !== null} onClose={() => { setSelected(null); setDone(false); }} title={done ? 'Session booked' : `Book — ${selected ? new Date(selected.starts_at).toLocaleDateString() : ''}`}>
        {done ? (
          <div className="space-y-4 text-center">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-500 dark:bg-emerald-950/60"><Check size={28} /></span>
            <p className="text-sm text-slate-600 dark:text-slate-300">Your mentorship session is confirmed. A calendar invite and video link will arrive by email.</p>
            <button className="btn-primary w-full" onClick={() => { setSelected(null); setDone(false); }}>Done</button>
          </div>
        ) : selected ? (
          <div className="space-y-5">
            <div className="rounded-xl bg-slate-50 px-4 py-3 dark:bg-slate-800/60">
              <p className="text-sm font-medium">{new Date(selected.starts_at).toLocaleString(undefined, { weekday: 'long', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</p>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{selected.focus} · {selected.duration_minutes} min</p>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">What do you want to work on?</label>
              <textarea className="input min-h-24" value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="e.g. Review my capstone architecture before I start building" />
            </div>
            {error && <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">{error}</p>}
            <button className="btn-primary w-full" onClick={book} disabled={busy}>
              {busy ? 'Booking…' : `Confirm — ${formatPrice(selected.price_cents)}`}
            </button>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
