import { Header, Footer } from '@/components/layout';
import { LandingPage } from '@/pages/LandingPage';
import { CatalogPage } from '@/pages/CatalogPage';
import { TrackPage } from '@/pages/TrackPage';
import { CoursePage } from '@/pages/CoursePage';
import { LessonPage } from '@/pages/LessonPage';
import { PricingPage } from '@/pages/PricingPage';
import { MentorshipPage } from '@/pages/MentorshipPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { SignInPage } from '@/pages/SignInPage';
import { CertificatesPage } from '@/pages/CertificatesPage';
import { AdminPage } from '@/pages/AdminPage';
import { useAuth } from '@/lib/auth';
import { useRouter } from '@/lib/router';
import { isSupabaseConfigured } from '@/lib/supabase';
import { Spinner } from '@/components/ui';
import { Database } from 'lucide-react';

export function AppRoutes() {
  const { loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Spinner label="Loading CodeCraft Academy…" />
      </div>
    );
  }

  return <PageView />;
}

function PageView() {
  const { path: page } = useRouter();
  const { userId, profile } = useAuth();
  const isAdmin = profile?.role === 'instructor';
  const cleanPath = page.replace(/\/+$/, '') || '/';

  if (!isSupabaseConfigured) {
    return (
      <div className="flex min-h-screen items-center justify-center p-6">
        <div className="card max-w-md p-10 text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-500 dark:bg-amber-950/60">
            <Database size={26} />
          </span>
          <h1 className="mt-4 text-xl font-extrabold">Database not connected</h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            The app is running, but it can't reach its database yet. Once the database connection is active, the catalog, lessons, accounts, and checkout will all come alive.
          </p>
          <p className="mt-4 text-xs text-slate-400">Try refreshing this page in a moment — the connection is usually restored automatically.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1">
        <PageRouter path={cleanPath} userId={userId} isAdmin={isAdmin} />
      </main>
      {!cleanPath.startsWith('/admin') && <Footer />}
    </div>
  );
}

function PageRouter({ path, userId, isAdmin }: { path: string; userId: string | null; isAdmin: boolean }) {
  // Admins can browse every page freely, and /dashboard opens AdminPage for them
  if (isAdmin) {
    if (path.startsWith('/admin') || path === '/dashboard' || path === '/signin' || path === '/signup') {
      return <AdminPage />;
    }
  } else if (userId && (path === '/' || path === '/signin' || path === '/signup')) {
    // Logged-in students skip the marketing landing page and go straight to their dashboard
    return <DashboardPage />;
  }

  if (path === '/') return <LandingPage />;
  if (path === '/courses') return <CatalogPage />;
  if (path === '/tracks') return <TrackPage />;
  if (path.startsWith('/tracks/')) return <TrackPage slug={path.split('/')[2]} />;
  if (path.startsWith('/courses/') && path.split('/').length > 3) {
    const [, , courseSlug, , lessonSlug] = path.split('/');
    return <LessonPage courseSlug={courseSlug} lessonSlug={lessonSlug} />;
  }
  if (path.startsWith('/courses/')) return <CoursePage slug={path.split('/')[2]} />;
  if (path === '/pricing') return <PricingPage />;
  if (path === '/mentorship') return <MentorshipPage />;
  if (path === '/signin') return <SignInPage mode="signin" />;
  if (path === '/signup') return <SignInPage mode="signup" />;
  if (path === '/dashboard') return <DashboardPage />;
  if (path === '/certificates') return <CertificatesPage />;
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center gap-4 py-32 text-center">
      <h1 className="text-5xl font-extrabold">404</h1>
      <p className="text-slate-500 dark:text-slate-400">That page does not exist — but your next lesson does.</p>
    </div>
  );
}
