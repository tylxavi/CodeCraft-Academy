import { useEffect, useState } from 'react';
import { Link } from '@/lib/router';
import { supabase, type Certificate, type Track } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { Spinner, EmptyState } from '@/components/ui';
import { Award, Download, GraduationCap } from 'lucide-react';

export function CertificatesPage() {
  const { userId } = useAuth();
  const [certs, setCerts] = useState<(Certificate & { track: Track | null })[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId) { setLoading(false); return; }
    (async () => {
      const [cs, ts] = await Promise.all([
        supabase.from('certificates').select('*').eq('user_id', userId).order('issued_at', { ascending: false }),
        supabase.from('tracks').select('*'),
      ]);
      const tracks = ts.data ?? [];
      setCerts((cs.data ?? []).map((c: Certificate) => ({ ...c, track: tracks.find((t: Track) => t.id === c.track_id) ?? null })));
      setLoading(false);
    })();
  }, [userId]);

  if (!userId) {
    return (
      <div className="mx-auto max-w-lg py-24 text-center">
        <EmptyState icon={<GraduationCap size={26} />} title="Sign in to view certificates" body="Finish a track and your certificate will appear here automatically." />
      </div>
    );
  }

  if (loading) return <Spinner label="Checking for certificates…" />;

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-extrabold tracking-tight">Your certificates</h1>
      <p className="mt-2 text-slate-600 dark:text-slate-300">Complete every lesson in a track to automatically earn its certificate.</p>

      {certs.length === 0 ? (
        <div className="mt-10">
          <EmptyState icon={<Award size={24} />} title="No certificates yet" body="Keep going — finish all lessons in a track and a verifiable certificate is issued instantly." />
          <div className="mt-4 text-center">
            <Link to="/tracks" className="btn-primary">Back to tracks</Link>
          </div>
        </div>
      ) : (
        <div className="mt-8 space-y-5">
          {certs.map((c) => (
            <div key={c.id} className="relative overflow-hidden rounded-2xl border-2 border-teal-600/30 bg-gradient-to-br from-teal-50 to-white p-8 dark:from-teal-950/40 dark:to-slate-900">
              <div className="pointer-events-none absolute -right-6 -top-6 text-teal-600/10">
                <Award size={180} />
              </div>
              <div className="relative">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-teal-700 dark:text-teal-300">Certificate of completion</p>
                <h2 className="mt-3 text-2xl font-extrabold">{c.track?.title ?? 'Track'}</h2>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                  Awarded {new Date(c.issued_at).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}
                </p>
                <div className="mt-6 flex flex-wrap items-center gap-4">
                  <button className="btn-primary !px-4 !py-2 text-xs" onClick={() => window.print()}>
                    <Download size={14} /> Download / print
                  </button>
                  <span className="code-font text-xs text-slate-500 dark:text-slate-400">Serial: {c.serial}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
