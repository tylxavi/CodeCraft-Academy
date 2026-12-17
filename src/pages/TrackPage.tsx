import { useEffect, useState } from 'react';
import { Link } from '@/lib/router';
import { supabase, formatPrice, type Course, type Track, type Lesson } from '@/lib/supabase';
import { LevelBadge, Spinner, EmptyState } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { ArrowRight, BookOpen, Clock, PlayCircle, Award, Lock, Layers } from 'lucide-react';

export function TrackPage({ slug }: { slug?: string }) {
  const { userId } = useAuth();
  const [allTracks, setAllTracks] = useState<Track[]>([]);
  const [track, setTrack] = useState<Track | null>(null);
  const [courses, setCourses] = useState<Course[]>([]);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [progress, setProgress] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    setLoading(true);
    setMissing(false);
    (async () => {
      if (!slug) {
        const [{ data: tData }, { data: cData }] = await Promise.all([
          supabase.from('tracks').select('*').order('sort_order'),
          supabase.from('courses').select('*').eq('published', true).order('sort_order'),
        ]);
        setAllTracks(tData ?? []);
        setCourses(cData ?? []);
        setLoading(false);
        return;
      }

      const { data: t } = await supabase.from('tracks').select('*').eq('slug', slug).maybeSingle();
      if (!t) { setMissing(true); setLoading(false); return; }
      setTrack(t);
      const { data: cs } = await supabase.from('courses').select('*').eq('track_id', t.id).eq('published', true).order('sort_order');
      const courseList = cs ?? [];
      setCourses(courseList);
      if (courseList.length > 0) {
        const courseIds = courseList.map((c) => c.id);
        const { data: ls } = await supabase.from('lessons').select('*').in('course_id', courseIds).eq('published', true).order('sort_order');
        setLessons(ls ?? []);
      } else {
        setLessons([]);
      }
      if (userId) {
        const { data: p } = await supabase.from('lesson_progress').select('lesson_id');
        setProgress(new Set((p ?? []).map((r) => r.lesson_id)));
      }
      setLoading(false);
    })();
  }, [slug, userId]);

  if (loading) return <Spinner label="Loading tracks…" />;

  // View 1: All Tracks Roadmap Overview (/tracks)
  if (!slug) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="max-w-2xl">
          <span className="badge bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300">
            <Layers size={13} /> Guided career roadmaps
          </span>
          <h1 className="mt-4 text-4xl font-extrabold tracking-tight">Learning Tracks</h1>
          <p className="mt-3 text-slate-600 dark:text-slate-300">
            Follow a step-by-step sequence of courses from fundamentals to production projects, and earn a verified certificate when you complete a track.
          </p>
        </div>

        {allTracks.length === 0 ? (
          <div className="mt-10">
            <EmptyState icon={<Layers size={24} />} title="No tracks yet" body="Learning tracks will appear here once published." />
          </div>
        ) : (
          <div className="mt-10 grid gap-6 md:grid-cols-2">
            {allTracks.map((t, idx) => {
              const trackCourses = courses.filter((c) => c.track_id === t.id);
              return (
                <div key={t.id} className="card flex flex-col justify-between p-7">
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-base font-extrabold text-teal-600 dark:bg-teal-950/60 dark:text-teal-300">
                        0{idx + 1}
                      </span>
                      <LevelBadge level={t.level} />
                    </div>
                    <h2 className="mt-5 text-2xl font-extrabold">{t.title}</h2>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{t.description}</p>

                    {trackCourses.length > 0 && (
                      <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                          Included courses ({trackCourses.length})
                        </p>
                        <ul className="mt-2.5 space-y-1.5">
                          {trackCourses.map((c, cIdx) => (
                            <li key={c.id} className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
                              <span className="text-xs font-bold text-teal-600 dark:text-teal-400">{cIdx + 1}.</span>
                              <span className="truncate">{c.title}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>

                  <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4 dark:border-slate-800">
                    <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                      <BookOpen size={14} /> {trackCourses.length} {trackCourses.length === 1 ? 'course' : 'courses'}
                      <span className="mx-1">·</span>
                      <Award size={14} className="text-teal-500" /> Certificate
                    </span>
                    <Link to={`/tracks/${t.slug}`} className="btn-primary !px-4 !py-2 text-xs">
                      Explore track <ArrowRight size={14} />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }
  // View 2: Single Track Detail (/tracks/:slug)
  if (missing || !track) {
    return <EmptyState icon={<BookOpen size={24} />} title="Track not found" body="This track does not exist. Head back to the catalog to browse available paths." />;
  }

  const totalLessons = lessons.length;
  const doneLessons = lessons.filter((l) => progress.has(l.id)).length;
  const pct = totalLessons > 0 ? Math.round((doneLessons / totalLessons) * 100) : 0;

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <Link to="/tracks" className="text-sm font-medium text-slate-500 hover:text-teal-600 dark:text-slate-400 dark:hover:text-teal-400">
        ← All tracks
      </Link>

      <div className="mt-6 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <h1 className="text-4xl font-extrabold tracking-tight">{track.title}</h1>
          <p className="mt-3 text-slate-600 dark:text-slate-300">{track.description}</p>
          <div className="mt-4 flex items-center gap-3">
            <LevelBadge level={track.level} />
            <span className="text-sm text-slate-500 dark:text-slate-400">{courses.length} courses · {totalLessons} lessons</span>
          </div>
        </div>
        {userId && (
          <div className="card w-full max-w-xs p-5">
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold">Track progress</span>
              <span className="text-teal-600 dark:text-teal-400">{pct}%</span>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div className="h-full rounded-full bg-teal-500 transition-all" style={{ width: `${pct}%` }} />
            </div>
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">{doneLessons} of {totalLessons} lessons complete</p>
            {pct === 100 && totalLessons > 0 && (
              <Link to="/certificates" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-teal-600 dark:text-teal-400">
                <Award size={15} /> Claim your certificate
              </Link>
            )}
          </div>
        )}
      </div>

      <div className="mt-10 space-y-5">
        {courses.map((course, idx) => {
          const courseLessons = lessons.filter((l) => l.course_id === course.id);
          const firstFree = courseLessons.find((l) => l.is_free_preview);
          const courseDone = courseLessons.filter((l) => progress.has(l.id)).length;
          return (
            <div key={course.id} className="card p-6">
              <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex gap-5">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-lg font-extrabold text-teal-600 dark:bg-teal-950/60 dark:text-teal-300">
                    {idx + 1}
                  </span>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-lg font-bold">{course.title}</h3>
                      {course.is_free ? (
                        <span className="badge bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">Free</span>
                      ) : (
                        <span className="text-sm font-bold text-teal-600 dark:text-teal-400">{formatPrice(course.price_cents)}</span>
                      )}
                    </div>
                    <p className="mt-1 max-w-xl text-sm text-slate-600 dark:text-slate-300">{course.summary}</p>
                    <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                      <Clock size={13} />
                      {courseLessons.reduce((sum, l) => sum + l.est_minutes, 0)} min · {courseLessons.length} lessons
                      {userId && courseDone > 0 && <span className="text-teal-600 dark:text-teal-400">· {courseDone} done</span>}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 gap-2">
                  {firstFree && (
                    <Link to={`/courses/${course.slug}/lessons/${firstFree.slug}`} className="btn-secondary !px-4 !py-2 text-xs">
                      <PlayCircle size={15} />
                      Free preview
                    </Link>
                  )}
                  <Link to={`/courses/${course.slug}`} className="btn-primary !px-4 !py-2 text-xs">
                    {course.is_free ? 'Start course' : 'View course'}
                    <ArrowRight size={15} />
                  </Link>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {!userId && (
        <div className="card mt-10 flex flex-col items-center gap-3 p-8 text-center">
          <Lock size={22} className="text-teal-600 dark:text-teal-400" />
          <h3 className="text-lg font-bold">Track your progress and earn certificates</h3>
          <p className="max-w-md text-sm text-slate-600 dark:text-slate-300">Create a free account to save completed lessons, monitor your pace, and unlock completion certificates.</p>
          <Link to="/signup" className="btn-primary mt-2">Create free account</Link>
        </div>
      )}
    </div>
  );
}
