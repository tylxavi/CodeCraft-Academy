import { useEffect, useState } from 'react';
import { Link, useRouter } from '@/lib/router';
import { supabase, formatPrice, type Course } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { Spinner, EmptyState, Modal } from '@/components/ui';
import {
  ArrowLeft, BarChart3, FileEdit, Tag, CalendarCheck, PlusCircle, ShieldAlert,
  DollarSign, Users, Star, MessageSquareCode,
} from 'lucide-react';

type Metrics = {
  total_revenue: number;
  paid_orders: number;
  total_learners: number;
  active_subscriptions: number;
  mentorship_revenue: number;
  pending_reviews: number;
};

type AdminSubmission = {
  id: string;
  learner: string;
  lesson_title: string;
  code: string;
  notes: string;
  status: string;
  feedback: string;
  created_at: string;
};

type AdminBooking = {
  id: string;
  learner: string;
  topic: string;
  starts_at: string;
  focus: string;
  status: string;
};

const emptyLesson = {
  id: null as string | null,
  course_id: '' as string,
  slug: '',
  title: '',
  lesson_kind: 'text',
  est_minutes: 15,
  is_free_preview: false,
  content: '',
  starter_code: '',
  language: 'html',
  published: true,
};

export function AdminPage() {
  const { userId, profile, refreshProfile } = useAuth();
  const { navigate } = useRouter();
  const [tab, setTab] = useState<'revenue' | 'content' | 'pricing' | 'reviews' | 'bookings'>('revenue');
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [courses, setCourses] = useState<Course[]>([]);
  const [submissions, setSubmissions] = useState<AdminSubmission[]>([]);
  const [bookings, setBookings] = useState<AdminBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [denied, setDenied] = useState(false);
  const [lessonForm, setLessonForm] = useState({ ...emptyLesson });
  const [lessonOpen, setLessonOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) return;
    (async () => {
      const [m, cs, subs, bs] = await Promise.all([
        supabase.rpc('admin_metrics').maybeSingle(),
        supabase.from('courses').select('*').order('sort_order'),
        supabase.rpc('admin_list_submissions'),
        supabase.rpc('admin_list_bookings'),
      ]);
      if (m.error || (m.data === null && !m.error)) {
        // null data means is_instructor() filtered the row out
        const instructorCheck = await supabase.rpc('is_instructor');
        if (!instructorCheck.data) { setDenied(true); setLoading(false); return; }
      }
      setMetrics((m.data as unknown as Metrics) ?? null);
      setCourses(cs.data ?? []);
      setSubmissions((subs.data as unknown as AdminSubmission[]) ?? []);
      setBookings((bs.data as unknown as AdminBooking[]) ?? []);
      setLoading(false);
    })();
  }, [userId]);

  if (!userId) {
    return (
      <div className="flex min-h-screen items-center justify-center p-6">
        <EmptyState icon={<ShieldAlert size={26} />} title="Admin access" body="Sign in with the instructor account to open the admin dashboard." />
      </div>
    );
  }

   if (denied || profile?.role !== 'instructor') {
    return (
      <div className="flex min-h-screen items-center justify-center p-6">
        <div className="card max-w-md p-8 text-center">
          <ShieldAlert size={30} className="mx-auto text-amber-500" />
          <h1 className="mt-4 text-xl font-extrabold">Restricted area</h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            This dashboard is limited to the instructor account.
          </p>
          <Link to="/" className="btn-secondary mt-5 w-full">Back to site</Link>
        </div>
      </div>
    );
  }

  const statCards = metrics ? [
    { icon: DollarSign, label: 'Total revenue', value: formatPrice(Number(metrics.total_revenue)) },
    { icon: Users, label: 'Learners', value: String(metrics.total_learners) },
    { icon: Star, label: 'Active subscriptions', value: String(metrics.active_subscriptions) },
    { icon: BarChart3, label: 'Paid orders', value: String(metrics.paid_orders) },
    { icon: MessageSquareCode, label: 'Mentorship revenue', value: formatPrice(Number(metrics.mentorship_revenue)) },
    { icon: FileEdit, label: 'Pending reviews', value: String(metrics.pending_reviews) },
  ] : [];

  const tabs = [
    { id: 'revenue' as const, label: 'Revenue', icon: BarChart3 },
    { id: 'content' as const, label: 'Lessons', icon: FileEdit },
    { id: 'pricing' as const, label: 'Pricing', icon: Tag },
    { id: 'reviews' as const, label: 'Reviews', icon: MessageSquareCode },
    { id: 'bookings' as const, label: 'Bookings', icon: CalendarCheck },
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0b1120]">
      <div className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Link to="/" className="rounded-lg p-2 text-slate-400 hover:text-teal-600 dark:hover:text-teal-400"><ArrowLeft size={18} /></Link>
            <h1 className="text-lg font-extrabold">Admin dashboard</h1>
          </div>
          <nav className="flex flex-wrap gap-1">
            {tabs.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold transition ${
                  tab === t.id ? 'bg-teal-600 text-white' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                <t.icon size={15} /> {t.label}
              </button>
            ))}
          </nav>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        {notice && <div className="mb-6 rounded-lg bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">{notice}</div>}

        {tab === 'revenue' && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {statCards.map((s) => (
              <div key={s.label} className="card flex items-center gap-4 p-5">
                <span className="rounded-xl bg-teal-50 p-3 text-teal-600 dark:bg-teal-950/60 dark:text-teal-300"><s.icon size={20} /></span>
                <div>
                  <p className="text-2xl font-extrabold">{s.value}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{s.label}</p>
                </div>
              </div>
            ))}
            {metrics && metrics.paid_orders === 0 && (
              <div className="sm:col-span-2 lg:col-span-3">
                <EmptyState icon={<BarChart3 size={24} />} title="No revenue yet" body="Once students purchase courses or subscriptions, their orders will show up here in real time." />
              </div>
            )}
          </div>
        )}

        {tab === 'content' && (
          <div>
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold">Lessons by course</h2>
              <button className="btn-primary" onClick={() => { setLessonForm({ ...emptyLesson, course_id: courses[0]?.id ?? '' }); setLessonOpen(true); }}>
                <PlusCircle size={16} /> New lesson
              </button>
            </div>
            <div className="mt-6 space-y-5">
              {courses.map((course) => (
                <div key={course.id} className="card p-5">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold">{course.title}</h3>
                    <button
                      className="text-xs font-semibold text-teal-600 hover:underline dark:text-teal-400"
                      onClick={() => { setLessonForm({ ...emptyLesson, course_id: course.id }); setLessonOpen(true); }}
                    >
                      + Add lesson
                    </button>
                  </div>
                  <CourseLessonList courseId={course.id} onEdit={(lesson) => { setLessonForm(lesson); setLessonOpen(true); }} />
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'pricing' && <PricingTab courses={courses} onSaved={() => setNotice('Pricing updated.')} />}

        {tab === 'reviews' && (
          <div className="space-y-4">
            {submissions.length === 0 ? (
              <EmptyState icon={<MessageSquareCode size={24} />} title="No submissions yet" body="When students send code from a lab, it lands here for your review." />
            ) : (
              submissions.map((s) => (
                <SubmissionCard key={s.id} submission={s} onReviewed={async (feedback) => {
                  await supabase.rpc('admin_review_submission', { p_id: s.id, p_feedback: feedback });
                  setSubmissions((prev) => prev.map((x) => (x.id === s.id ? { ...x, status: 'reviewed', feedback } : x)));
                }} />
              ))
            )}
          </div>
        )}

        {tab === 'bookings' && (
          <div className="card divide-y divide-slate-200 dark:divide-slate-800">
            {bookings.length === 0 ? (
              <div className="p-0"><EmptyState icon={<CalendarCheck size={24} />} title="No bookings yet" body="Mentorship sessions booked by students will appear here." /></div>
            ) : (
              bookings.map((b) => (
                <div key={b.id} className="flex flex-col gap-1 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm font-bold">{b.learner}</p>
                    <p className="text-sm text-slate-600 dark:text-slate-300">{b.focus}</p>
                    {b.topic && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">“{b.topic}”</p>}
                  </div>
                  <div className="text-left sm:text-right">
                    <p className="text-sm font-semibold">{new Date(b.starts_at).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</p>
                    <span className="badge bg-teal-50 capitalize text-teal-700 dark:bg-teal-950/60 dark:text-teal-300">{b.status}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Lesson editor */}
      <Modal open={lessonOpen} onClose={() => setLessonOpen(false)} title={lessonForm.id ? 'Edit lesson' : 'New lesson'}>
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setSaving(true);
            const slug = lessonForm.slug || lessonForm.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || `lesson-${Date.now()}`;
            await supabase.rpc('admin_upsert_lesson', {
              p_id: lessonForm.id,
              p_course_id: lessonForm.course_id,
              p_slug: slug,
              p_title: lessonForm.title,
              p_lesson_kind: lessonForm.lesson_kind,
              p_est_minutes: lessonForm.est_minutes,
              p_is_free_preview: lessonForm.is_free_preview,
              p_content: lessonForm.content,
              p_starter_code: lessonForm.starter_code,
              p_language: lessonForm.language,
              p_published: lessonForm.published,
            });
            setSaving(false);
            setLessonOpen(false);
            setNotice(lessonForm.id ? 'Lesson updated.' : 'Lesson created.');
            window.location.reload();
          }}
        >
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className="mb-1.5 block text-sm font-medium">Title</label>
              <input className="input" value={lessonForm.title} onChange={(e) => setLessonForm({ ...lessonForm, title: e.target.value })} required />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">Course</label>
              <select className="input" value={lessonForm.course_id} onChange={(e) => setLessonForm({ ...lessonForm, course_id: e.target.value })} required>
                <option value="">Choose…</option>
                {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">Type</label>
              <select className="input" value={lessonForm.lesson_kind} onChange={(e) => setLessonForm({ ...lessonForm, lesson_kind: e.target.value })}>
                <option value="text">Reading</option>
                <option value="video">Video</option>
                <option value="lab">Lab (sandbox)</option>
                <option value="quiz">Quiz</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">Minutes</label>
              <input type="number" min={1} className="input" value={lessonForm.est_minutes} onChange={(e) => setLessonForm({ ...lessonForm, est_minutes: Number(e.target.value) })} />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">Language (labs)</label>
              <select className="input" value={lessonForm.language} onChange={(e) => setLessonForm({ ...lessonForm, language: e.target.value })}>
                <option value="html">HTML/CSS</option>
                <option value="javascript">JavaScript</option>
                <option value="jsx">React (JSX)</option>
                <option value="sql">SQL</option>
              </select>
            </div>
            <div className="col-span-2">
              <label className="mb-1.5 block text-sm font-medium">Content (markdown supported)</label>
              <textarea className="input min-h-32 code-font" value={lessonForm.content} onChange={(e) => setLessonForm({ ...lessonForm, content: e.target.value })} />
            </div>
            {lessonForm.lesson_kind === 'lab' && (
              <div className="col-span-2">
                <label className="mb-1.5 block text-sm font-medium">Starter code</label>
                <textarea className="input min-h-32 code-font" value={lessonForm.starter_code} onChange={(e) => setLessonForm({ ...lessonForm, starter_code: e.target.value })} />
              </div>
            )}
            <label className="col-span-2 flex items-center gap-2 text-sm">
              <input type="checkbox" checked={lessonForm.is_free_preview} onChange={(e) => setLessonForm({ ...lessonForm, is_free_preview: e.target.checked })} />
              Free preview lesson
            </label>
            <label className="col-span-2 flex items-center gap-2 text-sm">
              <input type="checkbox" checked={lessonForm.published} onChange={(e) => setLessonForm({ ...lessonForm, published: e.target.checked })} />
              Published
            </label>
          </div>
          <button className="btn-primary w-full" disabled={saving}>{saving ? 'Saving…' : lessonForm.id ? 'Save changes' : 'Create lesson'}</button>
        </form>
      </Modal>
    </div>
  );
}

function CourseLessonList({ courseId, onEdit }: { courseId: string; onEdit: (lesson: { id: string; title: string; lesson_kind: string; est_minutes: number; is_free_preview: boolean; content: string; starter_code: string; language: string; published: boolean; course_id: string; slug: string }) => void }) {
  const [lessons, setLessons] = useState<LessonRow[]>([]);

  useEffect(() => {
    supabase.from('lessons').select('*').eq('course_id', courseId).order('sort_order').then(({ data }) => setLessons(data ?? []));
  }, [courseId]);

  return (
    <ul className="mt-3 divide-y divide-slate-200 dark:divide-slate-800">
      {lessons.map((l) => (
        <li key={l.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
          <div className="flex min-w-0 items-center gap-2">
            <span className={`h-2 w-2 shrink-0 rounded-full ${l.published ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-600'}`} />
            <span className="truncate font-medium">{l.title}</span>
            {l.is_free_preview && <span className="badge bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">Free</span>}
          </div>
          <button
            className="shrink-0 text-xs font-semibold text-teal-600 hover:underline dark:text-teal-400"
            onClick={() => onEdit({
              id: l.id,
              course_id: courseId,
              slug: l.slug,
              title: l.title,
              lesson_kind: l.lesson_kind,
              est_minutes: l.est_minutes,
              is_free_preview: l.is_free_preview,
              content: l.content,
              starter_code: l.starter_code,
              language: l.language,
              published: l.published,
            })}
          >
            Edit
          </button>
        </li>
      ))}
      {lessons.length === 0 && <li className="py-2 text-xs text-slate-400">No lessons yet.</li>}
    </ul>
  );
}

type LessonRow = {
  id: string;
  slug: string;
  title: string;
  lesson_kind: 'text' | 'video' | 'lab' | 'quiz';
  est_minutes: number;
  is_free_preview: boolean;
  content: string;
  starter_code: string;
  language: string;
  published: boolean;
};

function PricingTab({ courses, onSaved }: { courses: Course[]; onSaved: () => void }) {
  const [prices, setPrices] = useState<Record<string, { price: string; isFree: boolean }>>(
    Object.fromEntries(courses.map((c) => [c.id, { price: (c.price_cents / 100).toString(), isFree: c.is_free }]))
  );

  const save = async (courseId: string) => {
    const entry = prices[courseId];
    const cents = Math.round(parseFloat(entry.price || '0') * 100);
    await supabase.rpc('admin_update_course_price', { p_course_id: courseId, p_price_cents: cents, p_is_free: entry.isFree });
    onSaved();
  };

  return (
    <div className="card divide-y divide-slate-200 dark:divide-slate-800">
      {courses.map((c) => (
        <div key={c.id} className="flex flex-col gap-3 p-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <p className="font-bold">{c.title}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">{c.level} · {c.is_free ? 'Free course' : 'Paid course'}</p>
          </div>
          <div className="flex items-end gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-500">Price (USD)</label>
              <input
                className="input !w-28"
                type="number"
                min={0}
                step="0.01"
                value={prices[c.id]?.price ?? ''}
                onChange={(e) => setPrices({ ...prices, [c.id]: { ...prices[c.id], price: e.target.value } })}
              />
            </div>
            <label className="flex items-center gap-2 pb-2.5 text-sm">
              <input
                type="checkbox"
                checked={prices[c.id]?.isFree ?? false}
                onChange={(e) => setPrices({ ...prices, [c.id]: { ...prices[c.id], isFree: e.target.checked } })}
              />
              Free
            </label>
            <button className="btn-secondary !px-4 !py-2 text-xs" onClick={() => save(c.id)}>Save</button>
          </div>
        </div>
      ))}
    </div>
  );
}

function SubmissionCard({ submission, onReviewed }: { submission: AdminSubmission; onReviewed: (feedback: string) => Promise<void> }) {
  const [feedback, setFeedback] = useState(submission.feedback);
  const [busy, setBusy] = useState(false);

  return (
    <div className="card p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-bold">{submission.lesson_title}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">{submission.learner} · {new Date(submission.created_at).toLocaleDateString()}</p>
        </div>
        <span className={`badge ${submission.status === 'reviewed' ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300' : 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'}`}>
          {submission.status}
        </span>
      </div>
      {submission.notes && <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">“{submission.notes}”</p>}
      <pre className="code-font mt-3 max-h-56 overflow-auto rounded-xl bg-slate-950 p-4 text-xs leading-relaxed text-slate-200">{submission.code || '(no code submitted)'}</pre>
      {submission.status === 'pending' && (
        <div className="mt-4 space-y-3">
          <textarea className="input min-h-20" placeholder="Write feedback for the student…" value={feedback} onChange={(e) => setFeedback(e.target.value)} />
          <button
            className="btn-primary !py-2 text-xs"
            disabled={busy || !feedback.trim()}
            onClick={async () => { setBusy(true); await onReviewed(feedback); setBusy(false); }}
          >
            {busy ? 'Sending…' : 'Send feedback'}
          </button>
        </div>
      )}
      {submission.status !== 'pending' && submission.feedback && (
        <p className="mt-3 text-sm text-slate-600 dark:text-slate-300"><span className="font-semibold">Your feedback:</span> {submission.feedback}</p>
      )}
    </div>
  );
}
