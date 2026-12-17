import { useEffect, useMemo, useState } from 'react';
import { Link, useRouter } from '@/lib/router';
import { supabase, type Course, type Track, type Lesson } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { Preview } from '@/components/Preview';
import { Quiz } from '@/components/Quiz';
import { Spinner, EmptyState, Modal } from '@/components/ui';
import {
  ArrowLeft, ArrowRight, Play, RotateCcw, CheckCircle2, Lock, Sparkles,
  Send, BookOpen, Code2, FileText, Video, HelpCircle,
} from 'lucide-react';

// Minimal markdown rendering: headings, bold, code blocks, inline code, lists.
function Markdown({ text }: { text: string }) {
  const blocks = useMemo(() => text.split(/```/), [text]);
  return (
    <div className="space-y-4 leading-relaxed text-slate-700 dark:text-slate-300">
      {blocks.map((block, i) => {
        if (i % 2 === 1) {
          return (
            <pre key={i} className="code-font overflow-x-auto rounded-xl bg-slate-950 p-4 text-[13px] leading-relaxed text-slate-200">
              {block.replace(/^\w*\n/, '')}
            </pre>
          );
        }
        return (
          <div key={i} className="space-y-3">
            {block.split('\n\n').map((para, pi) => {
              const trimmed = para.trim();
              if (!trimmed) return null;
              if (trimmed.startsWith('## ')) {
                return <h3 key={pi} className="pt-2 text-lg font-bold text-slate-900 dark:text-white">{trimmed.slice(3)}</h3>;
              }
              if (trimmed.startsWith('- ')) {
                return (
                  <ul key={pi} className="list-disc space-y-1.5 pl-5">
                    {trimmed.split('\n').map((li, li2) => (
                      <li key={li2} dangerouslySetInnerHTML={{ __html: inline(li.replace(/^- /, '')) }} />
                    ))}
                  </ul>
                );
              }
              return <p key={pi} dangerouslySetInnerHTML={{ __html: inline(trimmed) }} />;
            })}
          </div>
        );
      })}
    </div>
  );
}

const inline = (s: string) =>
  s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/`(.+?)`/g, '<code class="code-font rounded bg-slate-100 px-1.5 py-0.5 text-[13px] text-teal-700 dark:bg-slate-800 dark:text-teal-300">$1</code>');

export function LessonPage({ courseSlug, lessonSlug }: { courseSlug: string; lessonSlug: string }) {
  const { userId } = useAuth();
  const { navigate } = useRouter();
  const [course, setCourse] = useState<Course | null>(null);
  const [track, setTrack] = useState<Track | null>(null);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [progress, setProgress] = useState<Set<string>>(new Set());
  const [hasAccess, setHasAccess] = useState(false);
  const [loading, setLoading] = useState(true);
  const [missing, setMissing] = useState(false);
  const [code, setCode] = useState('');
  const [runToken, setRunToken] = useState(0);
  const [showRun, setShowRun] = useState(false);
  const [quizPassed, setQuizPassed] = useState(false);

  useEffect(() => {
    setQuizPassed(false);
    setShowRun(false);
  }, [lessonSlug]);
  const [justCompleted, setJustCompleted] = useState(false);
  const [submitOpen, setSubmitOpen] = useState(false);
  const [submitNotes, setSubmitNotes] = useState('');
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    (async () => {
      const { data: c } = await supabase.from('courses').select('*').eq('slug', courseSlug).maybeSingle();
      if (!c) { setMissing(true); setLoading(false); return; }
      setCourse(c);
      const { data: t } = await supabase.from('tracks').select('*').eq('id', c.track_id).maybeSingle();
      setTrack(t ?? null);
      const { data: ls } = await supabase.from('lessons').select('*').eq('course_id', c.id).eq('published', true).order('sort_order');
      const list = ls ?? [];
      setLessons(list);
      const current = list.find((l) => l.slug === lessonSlug);
      if (current) setCode(current.starter_code);
      if (current?.lesson_kind === 'quiz') setQuizPassed(false);
      if (userId) {
        const [p, access] = await Promise.all([
          supabase.from('lesson_progress').select('lesson_id'),
          supabase.rpc('has_course_access', { p_course_id: c.id }).maybeSingle(),
        ]);
        setProgress(new Set((p.data ?? []).map((r: { lesson_id: string }) => r.lesson_id)));
        setHasAccess(Boolean(access.data));
      } else {
        setHasAccess(c.is_free);
      }
      setLoading(false);
    })();
  }, [courseSlug, lessonSlug, userId]);

  const lesson = lessons.find((l) => l.slug === lessonSlug);
  const idx = lessons.findIndex((l) => l.slug === lessonSlug);
  const prev = idx > 0 ? lessons[idx - 1] : null;
  const next = idx >= 0 && idx < lessons.length - 1 ? lessons[idx + 1] : null;

  if (loading) return <Spinner label="Loading lesson…" />;
  if (missing || !course || !lesson) {
    return <EmptyState icon={<FileText size={24} />} title="Lesson not found" body="This lesson does not exist in the catalog." />;
  }

  const isCompleted = progress.has(lesson.id);
  const locked = !(hasAccess || lesson.is_free_preview);

  if (locked) {
    return (
      <div className="mx-auto max-w-lg py-24 text-center">
        <div className="card p-10">
          <Lock size={30} className="mx-auto text-teal-600 dark:text-teal-400" />
          <h1 className="mt-4 text-2xl font-extrabold">This lesson is locked</h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">Unlock the full course with a one-time purchase, or get every course with all-access. The first lesson of every course is free.</p>
          <div className="mt-6 flex justify-center gap-3">
            <Link to={`/courses/${courseSlug}`} className="btn-secondary">Course details</Link>
            <Link to="/pricing" className="btn-primary">Unlock access</Link>
          </div>
        </div>
      </div>
    );
  }

  const markComplete = async () => {
    if (!userId || isCompleted) return true;
    const { error } = await supabase.from('lesson_progress').insert({ lesson_id: lesson.id });
    if (error) return false;
    setProgress((prevSet) => new Set(prevSet).add(lesson.id));
    return true;
  };

  const onComplete = async () => {
    if (!userId) {
      navigate('/pricing');
      return;
    }
    const ok = await markComplete();
    if (ok) {
      setJustCompleted(true);
      setTimeout(() => setJustCompleted(false), 2500);
    }
  };

  const isLab = lesson.lesson_kind === 'lab';
  const isQuiz = lesson.lesson_kind === 'quiz';
  const canAdvance = !isQuiz || quizPassed || isCompleted;

  const kindBadge = {
    lab: { icon: Code2, label: 'Interactive lab' },
    quiz: { icon: HelpCircle, label: 'Checkpoint quiz' },
    video: { icon: Video, label: 'Video lesson' },
    text: { icon: BookOpen, label: 'Reading' },
  }[lesson.lesson_kind];

  return (
    <div className="flex h-[calc(100vh-4rem)] flex-col">
      {/* Lesson top bar */}
      <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 dark:border-slate-800 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <Link to={`/courses/${courseSlug}`} className="shrink-0 rounded-lg p-1.5 text-slate-400 hover:text-teal-600 dark:hover:text-teal-400" aria-label="Back to course">
            <ArrowLeft size={18} />
          </Link>
          <div className="min-w-0">
            <p className="truncate text-xs font-medium text-slate-400">{track?.title} · {course.title}</p>
            <h1 className="truncate text-sm font-bold sm:text-base">{lesson.title}</h1>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {isCompleted && (
            <span className="badge hidden bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 sm:inline-flex">
              <CheckCircle2 size={13} /> Completed
            </span>
          )}
          <button
            onClick={onComplete}
            disabled={isCompleted}
            className="btn-primary !px-4 !py-1.5 text-xs disabled:opacity-60"
          >
            <CheckCircle2 size={14} />
            {isCompleted ? 'Done' : 'Mark complete'}
          </button>
        </div>
      </div>

      {justCompleted && (
        <div className="bg-emerald-600 px-4 py-2 text-center text-sm font-semibold text-white">
          Lesson complete — nice work!
        </div>
      )}

      <div className={`flex flex-1 flex-col overflow-hidden ${isLab ? 'lg:flex-row' : ''}`}>
        {/* Tutorial pane */}
        <div className={`flex-1 overflow-y-auto p-5 sm:p-8 ${isLab ? 'lg:w-1/2 lg:border-r dark:border-slate-800' : 'mx-auto w-full max-w-3xl'}`}>
          <div className="mb-5 flex items-center gap-2">
            <span className="badge bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300">
              <kindBadge.icon size={13} /> {kindBadge.label}
            </span>
            <span className="text-xs text-slate-400">{lesson.est_minutes} min</span>
          </div>

          {lesson.lesson_kind === 'video' ? (
            <div className="space-y-6">
              <div className="flex aspect-video items-center justify-center rounded-2xl bg-slate-950">
                <div className="text-center">
                  <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur">
                    <Play size={28} />
                  </span>
                  <p className="mt-3 text-sm text-slate-300">Video lesson: {lesson.title}</p>
                  <p className="mt-1 text-xs text-slate-500">Video hosting connects in the next milestone — the transcript below covers the full material.</p>
                </div>
              </div>
              <Markdown text={lesson.content} />
            </div>
          ) : isQuiz ? (
            <>
              <Markdown text={lesson.content} />
              <div className="mt-6">
                <Quiz questions={lesson.quiz} onPassed={() => setQuizPassed(true)} />
              </div>
            </>
          ) : (
            <Markdown text={lesson.content} />
          )}

          {/* Bottom nav */}
          <div className="mt-10 flex items-center justify-between border-t border-slate-200 pt-5 dark:border-slate-800">
            {prev ? (
              <Link to={`/courses/${courseSlug}/lessons/${prev.slug}`} className="btn-secondary !px-4 !py-2 text-xs">
                <ArrowLeft size={14} /> Previous
              </Link>
            ) : <span />}
            {next ? (
              canAdvance ? (
                <Link to={`/courses/${courseSlug}/lessons/${next.slug}`} className="btn-primary !px-4 !py-2 text-xs">
                  Next lesson <ArrowRight size={14} />
                </Link>
              ) : (
                <span className="text-xs text-slate-400">Pass the quiz to continue</span>
              )
            ) : (
              <Link to={track ? `/tracks/${track.slug}` : '/courses'} className="btn-primary !px-4 !py-2 text-xs">
                Finish course <ArrowRight size={14} />
              </Link>
            )}
          </div>
        </div>

        {/* Sandbox pane for labs */}
        {isLab && (
          <div className="flex h-[60vh] shrink-0 flex-col border-t border-slate-200 dark:border-slate-800 lg:h-auto lg:w-1/2 lg:border-t-0">
            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-2 dark:border-slate-800">
              <span className="code-font text-xs text-slate-400">sandbox — {lesson.language}</span>
              <div className="flex gap-2">
                <button onClick={() => setCode(lesson.starter_code)} className="btn-secondary !px-3 !py-1.5 text-xs">
                  <RotateCcw size={13} /> Reset
                </button>
                <button
                  onClick={() => { setShowRun(true); setRunToken((t) => t + 1); }}
                  className="btn-primary !px-4 !py-1.5 text-xs"
                >
                  <Play size={13} /> Run
                </button>
              </div>
            </div>
            <div className="grid flex-1 grid-rows-2 overflow-hidden lg:grid-rows-[1fr_1fr]">
              <textarea
                value={code}
                onChange={(e) => setCode(e.target.value)}
                spellCheck={false}
                className="code-font h-full w-full resize-none border-b border-slate-200 bg-slate-950 p-4 text-[13px] leading-relaxed text-slate-100 outline-none dark:border-slate-800"
              />
              <div className="overflow-hidden bg-white dark:bg-slate-950">
                {showRun ? (
                  <Preview key={runToken} code={code} language={lesson.language} runToken={runToken} />
                ) : (
                  <div className="flex h-full items-center justify-center text-sm text-slate-400">
                    Press <span className="mx-1.5 inline-flex items-center gap-1 rounded bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300"><Play size={11} /> Run</span> to see your code come alive
                  </div>
                )}
              </div>
            </div>
            <div className="flex items-center justify-between gap-3 border-t border-slate-200 px-4 py-2 dark:border-slate-800">
              <p className="text-xs text-slate-400">Stuck? Send your code for human review.</p>
              <button
                onClick={async () => { setSubmitOpen(true); }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-teal-600 hover:underline dark:text-teal-400"
              >
                <Send size={12} /> Submit for review
              </button>
            </div>
          </div>
        )}
      </div>

      <Modal open={submitOpen} onClose={() => setSubmitOpen(false)} title="Submit for code review">
        {submitted ? (
          <div className="space-y-4 text-center">
            <CheckCircle2 size={32} className="mx-auto text-emerald-500" />
            <p className="text-sm text-slate-600 dark:text-slate-300">Your code is in the review queue. Feedback lands in your dashboard — usually within 24 hours.</p>
            <button className="btn-primary w-full" onClick={() => { setSubmitOpen(false); setSubmitted(false); }}>Close</button>
          </div>
        ) : userId ? (
          <form
            className="space-y-4"
            onSubmit={async (e) => {
              e.preventDefault();
              await supabase.from('submissions').insert({ lesson_id: lesson.id, code, notes: submitNotes });
              setSubmitted(true);
            }}
          >
            <div>
              <label className="mb-1.5 block text-sm font-medium">What would you like feedback on?</label>
              <textarea
                className="input min-h-24"
                value={submitNotes}
                onChange={(e) => setSubmitNotes(e.target.value)}
                placeholder="e.g. Is my naming clear? Is there a cleaner way to write this?"
              />
            </div>
            <button className="btn-primary w-full">Send for review</button>
          </form>
        ) : (
          <div className="space-y-4 text-center">
            <p className="text-sm text-slate-600 dark:text-slate-300">Sign in to submit code for personal review.</p>
            <button className="btn-primary w-full" onClick={() => setSubmitOpen(false)}>Got it</button>
          </div>
        )}
      </Modal>
    </div>
  );
}
