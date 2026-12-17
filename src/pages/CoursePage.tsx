import { useEffect, useState } from 'react';
import { Link, useRouter } from '@/lib/router';
import { supabase, formatPrice, type Course, type Track, type Lesson } from '@/lib/supabase';
import { LevelBadge, Spinner, EmptyState } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { PlayCircle, Clock, FileText, Code2, HelpCircle, Video, CheckCircle2, Lock, ShoppingCart, ArrowLeft, Award, BookOpen } from 'lucide-react';

const kindIcon = (kind: Lesson['lesson_kind']) => {
  switch (kind) {
    case 'lab': return <Code2 size={16} />;
    case 'quiz': return <HelpCircle size={16} />;
    case 'video': return <Video size={16} />;
    default: return <FileText size={16} />;
  }
};

const kindLabel = (kind: Lesson['lesson_kind']) => {
  switch (kind) {
    case 'lab': return 'Lab';
    case 'quiz': return 'Quiz';
    case 'video': return 'Video';
    default: return 'Lesson';
  }
};

export function CoursePage({ slug }: { slug: string }) {
  const { userId } = useAuth();
  const { navigate } = useRouter();
  const [course, setCourse] = useState<Course | null>(null);
  const [track, setTrack] = useState<Track | null>(null);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [progress, setProgress] = useState<Set<string>>(new Set());
  const [hasAccess, setHasAccess] = useState(false);
  const [loading, setLoading] = useState(true);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    (async () => {
      const { data: c } = await supabase.from('courses').select('*').eq('slug', slug).maybeSingle();
      if (!c) { setMissing(true); setLoading(false); return; }
      setCourse(c);
      const { data: t } = await supabase.from('tracks').select('*').eq('id', c.track_id).maybeSingle();
      setTrack(t ?? null);
      const { data: ls } = await supabase.from('lessons').select('*').eq('course_id', c.id).eq('published', true).order('sort_order');
      setLessons(ls ?? []);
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
  }, [slug, userId]);

  if (loading) return <Spinner label="Loading course…" />;
  if (missing || !course) {
    return <EmptyState icon={<BookOpen size={24} />} title="Course not found" body="This course does not exist. Browse the catalog to find an alternative." />;
  }

  const firstLesson = lessons[0];
  const owned = course.is_free || hasAccess;
  const totalMinutes = lessons.reduce((sum, l) => sum + l.est_minutes, 0);

    const startOrResume = () => {
    if (!firstLesson) return;
    if (!owned) {
      navigate('/pricing');
      return;
    }
    const done = lessons.find((l) => !progress.has(l.id));
    const target = done ?? lessons[0];
    navigate(`/courses/${slug}/lessons/${target.slug}`);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <Link to={track ? `/tracks/${track.slug}` : '/courses'} className="inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-teal-600 dark:text-slate-400 dark:hover:text-teal-400">
        <ArrowLeft size={15} />
        {track ? track.title : 'All courses'}
      </Link>

      <div className="mt-6 lg:grid lg:grid-cols-[1fr_340px] lg:gap-10">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <LevelBadge level={course.level} />
            <span className="flex items-center gap-1 text-sm text-slate-500 dark:text-slate-400">
              <Clock size={14} /> {totalMinutes} min total
            </span>
          </div>
          <h1 className="mt-4 text-4xl font-extrabold tracking-tight">{course.title}</h1>
          <p className="mt-4 max-w-2xl leading-relaxed text-slate-600 dark:text-slate-300">{course.description || course.summary}</p>

          <h2 className="mt-10 text-xl font-bold">Curriculum</h2>
          <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800">
            {lessons.map((lesson, i) => {
              const unlocked = owned || lesson.is_free_preview;
              const done = progress.has(lesson.id);
              const link = unlocked ? `/courses/${slug}/lessons/${lesson.slug}` : null;
              const inner = (
                <div className={`flex items-center gap-4 px-5 py-4 transition ${i > 0 ? 'border-t border-slate-200 dark:border-slate-800' : ''} ${unlocked ? 'bg-white hover:bg-slate-50 dark:bg-slate-900 dark:hover:bg-slate-800/60' : 'bg-slate-50 dark:bg-slate-900/40'}`}>
                  <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${done ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-300' : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'}`}>
                    {done ? <CheckCircle2 size={17} /> : unlocked ? kindIcon(lesson.lesson_kind) : <Lock size={15} />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className={`truncate text-sm font-semibold ${unlocked ? '' : 'text-slate-400 dark:text-slate-500'}`}>{lesson.title}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{kindLabel(lesson.lesson_kind)} · {lesson.est_minutes} min{lesson.is_free_preview && !owned ? ' · Free preview' : ''}</p>
                  </div>
                  {lesson.is_free_preview && !owned && (
                    <span className="badge bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">Preview</span>
                  )}
                </div>
              );
              return link ? <Link key={lesson.id} to={link}>{inner}</Link> : <div key={lesson.id}>{inner}</div>;
            })}
          </div>
        </div>

        <aside className="mt-10 lg:mt-0">
          <div className="card sticky top-24 p-6">
            <div className="flex items-baseline gap-2">
              {course.is_free ? (
                <span className="text-3xl font-extrabold text-emerald-600 dark:text-emerald-400">Free</span>
              ) : (
                <>
                  <span className="text-3xl font-extrabold">{formatPrice(course.price_cents)}</span>
                  <span className="text-sm text-slate-500 dark:text-slate-400">one-time</span>
                </>
              )}
            </div>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {course.is_free ? 'Full access, no card required.' : 'Lifetime access · free preview included'}
            </p>

            {owned ? (
              <button onClick={startOrResume} className="btn-primary mt-5 w-full">
                <PlayCircle size={17} />
                {progress.size > 0 ? 'Continue learning' : 'Start course'}
              </button>
            ) : userId ? (
              <button onClick={startOrResume} className="btn-primary mt-5 w-full">
                <ShoppingCart size={17} />
                Buy this course
              </button>
            ) : (
              <button onClick={startOrResume} className="btn-primary mt-5 w-full">
                <PlayCircle size={17} />
                Try the free preview
              </button>
            )}

            <ul className="mt-6 space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
              <li className="flex items-center gap-2"><CheckCircle2 size={15} className="text-teal-500" /> {lessons.length} lessons</li>
              <li className="flex items-center gap-2"><Code2 size={15} className="text-teal-500" /> Interactive sandbox labs</li>
              <li className="flex items-center gap-2"><HelpCircle size={15} className="text-teal-500" /> Checkpoint quizzes</li>
              <li className="flex items-center gap-2"><Award size={15} className="text-teal-500" /> Counts toward track certificate</li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
