import { useEffect, useMemo, useState } from 'react';
import { Link } from '@/lib/router';
import { supabase, formatPrice, type Course, type Track } from '@/lib/supabase';
import { LevelBadge, Spinner, EmptyState } from '@/components/ui';
import { Search, BookOpen, ArrowRight, Filter } from 'lucide-react';

const levels = ['all', 'beginner', 'intermediate', 'advanced'] as const;

export function CatalogPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [tracks, setTracks] = useState<Track[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState('');
  const [level, setLevel] = useState<(typeof levels)[number]>('all');
  const [trackSlug, setTrackSlug] = useState('all');

  useEffect(() => {
    (async () => {
      const [c, t] = await Promise.all([
        supabase.from('courses').select('*').eq('published', true).order('sort_order'),
        supabase.from('tracks').select('*').order('sort_order'),
      ]);
      if (c.error || t.error) { setFailed(true); } else {
        setCourses(c.data ?? []);
        setTracks(t.data ?? []);
      }
      setLoading(false);
    })();
  }, []);

  const filtered = useMemo(() => {
    return courses.filter((c) => {
      if (level !== 'all' && c.level !== level) return false;
      if (trackSlug !== 'all') {
        const track = tracks.find((t) => t.id === c.track_id);
        if (track?.slug !== trackSlug) return false;
      }
      if (query && !`${c.title} ${c.summary}`.toLowerCase().includes(query.toLowerCase())) return false;
      return true;
    });
  }, [courses, tracks, query, level, trackSlug]);

  if (loading) return <Spinner label="Loading the catalog…" />;
  if (failed) return <EmptyState icon={<BookOpen size={24} />} title="Could not load courses" body="Something went wrong reaching the catalog. Please refresh and try again." />;

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <div className="max-w-2xl">
        <h1 className="text-4xl font-extrabold tracking-tight">Course catalog</h1>
        <p className="mt-3 text-slate-600 dark:text-slate-300">
          Every course includes a free preview lesson. Buy courses individually, or unlock everything with all-access.
        </p>
      </div>

      <div className="mt-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full max-w-sm">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            className="input !pl-10"
            placeholder="Search courses…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Filter size={16} className="text-slate-400" />
          {levels.map((l) => (
            <button
              key={l}
              onClick={() => setLevel(l)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize transition ${
                level === l
                  ? 'bg-teal-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
              }`}
            >
              {l}
            </button>
          ))}
          <select
            className="input !w-auto !py-1.5 text-xs font-semibold"
            value={trackSlug}
            onChange={(e) => setTrackSlug(e.target.value)}
          >
            <option value="all">All tracks</option>
            {tracks.map((t) => (
              <option key={t.id} value={t.slug}>{t.title}</option>
            ))}
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="mt-12">
          <EmptyState icon={<Search size={24} />} title="No courses match" body="Try a different search term or clear the filters." />
        </div>
      ) : (
        <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((course) => {
            const track = tracks.find((t) => t.id === course.track_id);
            return (
              <Link key={course.id} to={`/courses/${course.slug}`} className="card group flex flex-col p-6 transition hover:-translate-y-1 hover:shadow-lg">
                <div className="flex items-center justify-between gap-2">
                  <LevelBadge level={course.level} />
                  {course.is_free ? (
                    <span className="badge bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">Free</span>
                  ) : (
                    <span className="text-sm font-bold text-teal-600 dark:text-teal-400">{formatPrice(course.price_cents)}</span>
                  )}
                </div>
                {track && <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-slate-400">{track.title}</p>}
                <h3 className="mt-1 text-lg font-bold group-hover:text-teal-600 dark:group-hover:text-teal-400">{course.title}</h3>
                <p className="mt-2 line-clamp-3 flex-1 text-sm text-slate-600 dark:text-slate-300">{course.summary}</p>
                <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-teal-600 dark:text-teal-400">
                  View course <ArrowRight size={14} />
                </span>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
