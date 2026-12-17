import { useEffect, useState } from 'react';
import { Link } from '@/lib/router';
import { supabase, type Course, type Lesson, type Order, type Submission, type Track } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { formatPrice } from '@/lib/supabase';
import { Spinner, EmptyState, LevelBadge } from '@/components/ui';
import { GraduationCap, BookOpen, ShoppingCart, Send, ArrowRight, Award, CreditCard } from 'lucide-react';

type EnrichedSubmission = Submission & { lesson: Lesson | null };

export function DashboardPage() {
  const { userId, profile, signOut } = useAuth();
  const [loading, setLoading] = useState(true);
  const [progressIds, setProgressIds] = useState<Set<string>>(new Set());
  const [courses, setCourses] = useState<Course[]>([]);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [submissions, setSubmissions] = useState<EnrichedSubmission[]>([]);
  const [activeCourses, setActiveCourses] = useState<Course[]>([]);
  const [tracks, setTracks] = useState<Track[]>([]);

  useEffect(() => {
    if (!userId) return;
    (async () => {
      const [p, cs, ls, os, subs, ts] = await Promise.all([
        supabase.from('lesson_progress').select('lesson_id'),
        supabase.from('courses').select('*').eq('published', true).order('sort_order'),
        supabase.from('lessons').select('*').eq('published', true).order('sort_order'),
        supabase.from('orders').select('*').order('created_at', { ascending: false }).limit(10),
        supabase.from('submissions').select('*').order('created_at', { ascending: false }).limit(10),
        supabase.from('tracks').select('*').order('sort_order'),
      ]);
      setProgressIds(new Set((p.data ?? []).map((r: { lesson_id: string }) => r.lesson_id)));
      setCourses(cs.data ?? []);
      setLessons(ls.data ?? []);
      setOrders(os.data ?? []);
      const enriched = (subs.data ?? []).map((s: Submission) => ({
        ...s,
        lesson: (ls.data ?? []).find((l: Lesson) => l.id === s.lesson_id) ?? null,
      }));
      setSubmissions(enriched);
      // "Active" = courses where at least one lesson is complete but not all
      const started = new Set<string>();
      const lessonById = new Map((ls.data ?? []).map((l: Lesson) => [l.id, l]));
      const doneRows = (p.data ?? []).map((r: { lesson_id: string }) => r.lesson_id);
      for (const pid of doneRows) {
        const lesson = lessonById.get(pid);
        if (lesson) started.add(lesson.course_id);
      }
      setActiveCourses((cs.data ?? []).filter((c: Course) => started.has(c.id)));
      setTracks(ts.data ?? []);

      // Auto-issue certificates for any fully completed tracks
      const { data: existingCerts } = await supabase.from('certificates').select('track_id');
      const certifiedTrackIds = new Set((existingCerts ?? []).map((c: { track_id: string }) => c.track_id));
      for (const track of ts.data ?? []) {
        if (certifiedTrackIds.has(track.id)) continue;
        const { data: completion } = await supabase.rpc('track_completion', { p_track_id: track.id }).maybeSingle() as { data: { completed: number; total: number } | null };
        if (completion && completion.total > 0 && completion.completed >= completion.total) {
          await supabase.from('certificates').insert({
            track_id: track.id,
            serial: `CC-${track.slug.slice(0, 6).toUpperCase()}-${Date.now().toString(36).toUpperCase()}`,
          });
        }
      }

      setLoading(false);
    })();
  }, [userId]);

  if (!userId) {
    return (
      <div className="mx-auto max-w-lg py-24 text-center">
        <EmptyState
          icon={<GraduationCap size={26} />}
          title="Sign in to see your dashboard"
          body="Your progress, purchases, code reviews, and certificates all live here once you have an account."
        />
        <button onClick={() => signOut()} className="hidden" />
      </div>
    );
  }

  if (loading) return <Spinner label="Loading your dashboard…" />;

  const totalLessons = lessons.length;
  const doneCount = lessons.filter((l) => progressIds.has(l.id)).length;
  const overallPct = totalLessons ? Math.round((doneCount / totalLessons) * 100) : 0;
  const spent = orders.filter((o) => o.status === 'paid').reduce((sum, o) => sum + o.amount_cents, 0);

  const stats = [
    { icon: BookOpen, label: 'Lessons completed', value: `${doneCount} / ${totalLessons}` },
    { icon: CreditCard, label: 'Invested in learning', value: formatPrice(spent) },
    { icon: Send, label: 'Code reviews', value: String(submissions.length) },
    { icon: Award, label: tracks.length + ' tracks available', value: 'View', href: '/tracks' },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Welcome back, {profile?.display_name || 'developer'}</h1>
          <p className="mt-2 text-slate-600 dark:text-slate-300">You are {overallPct}% through the library. Keep the streak alive.</p>
        </div>
        <Link to="/courses" className="btn-secondary">
          Continue learning <ArrowRight size={15} />
        </Link>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => {
          const inner = (
            <div className="card flex items-center gap-4 p-5">
              <span className="rounded-xl bg-teal-50 p-3 text-teal-600 dark:bg-teal-950/60 dark:text-teal-300"><s.icon size={20} /></span>
              <div>
                <p className="text-xl font-extrabold">{s.value}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{s.label}</p>
              </div>
            </div>
          );
          return s.href ? <Link key={s.label} to={s.href}>{inner}</Link> : <div key={s.label}>{inner}</div>;
        })}
      </div>

      <div className="mt-10">
        <h2 className="text-xl font-bold">Your progress by course</h2>
        {activeCourses.length === 0 ? (
          <div className="mt-4">
            <EmptyState icon={<BookOpen size={24} />} title="No courses started yet" body="Complete your first lesson and it will show up here with a progress bar." />
            <div className="mt-4 text-center">
              <Link to="/courses" className="btn-primary">Browse courses</Link>
            </div>
          </div>
        ) : (
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {activeCourses.map((course) => {
              const courseLessons = lessons.filter((l) => l.course_id === course.id);
              const done = courseLessons.filter((l) => progressIds.has(l.id)).length;
              const pct = courseLessons.length ? Math.round((done / courseLessons.length) * 100) : 0;
              const nextLesson = courseLessons.find((l) => !progressIds.has(l.id));
              return (
                <div key={course.id} className="card p-5">
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="font-bold">{course.title}</h3>
                    <LevelBadge level={course.level} />
                  </div>
                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div className="h-full rounded-full bg-teal-500 transition-all" style={{ width: `${pct}%` }} />
                  </div>
                  <div className="mt-3 flex items-center justify-between text-sm">
                    <span className="text-slate-500 dark:text-slate-400">{done} of {courseLessons.length} lessons</span>
                    {nextLesson && (
                      <Link to={`/courses/${course.slug}/lessons/${nextLesson.slug}`} className="font-semibold text-teal-600 hover:underline dark:text-teal-400">
                        Resume
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-2">
        <div>
          <h2 className="text-xl font-bold">Recent purchases</h2>
          {orders.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">No purchases yet. <Link to="/pricing" className="font-semibold text-teal-600 dark:text-teal-400">See plans</Link></p>
          ) : (
            <div className="card mt-4 divide-y divide-slate-200 dark:divide-slate-800">
              {orders.map((o) => (
                <div key={o.id} className="flex items-center justify-between px-5 py-3.5 text-sm">
                  <div>
                    <p className="font-semibold capitalize">{o.kind === 'course' ? 'Course purchase' : o.kind}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{new Date(o.created_at).toLocaleDateString()}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold">{formatPrice(o.amount_cents, o.currency.toUpperCase())}</p>
                    <span className={`badge ${o.status === 'paid' ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300' : 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'}`}>
                      {o.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div>
          <h2 className="text-xl font-bold">Code review queue</h2>
          {submissions.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">Submit code from any lab and feedback will appear here.</p>
          ) : (
            <div className="card mt-4 divide-y divide-slate-200 dark:divide-slate-800">
              {submissions.map((s) => (
                <div key={s.id} className="flex items-center justify-between gap-3 px-5 py-3.5 text-sm">
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{s.lesson?.title ?? 'Lesson'}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{new Date(s.created_at).toLocaleDateString()}</p>
                  </div>
                  <span className={`badge shrink-0 ${s.status === 'reviewed' ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'}`}>
                    {s.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

