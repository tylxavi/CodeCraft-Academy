import { useEffect, useState } from 'react';
import { Link, useRouter } from '@/lib/router';
import { useAuth } from '@/lib/auth';
import { useTheme } from '@/lib/theme';
import { supabase } from '@/lib/supabase';
import {
  Code2, Menu, X, Sun, Moon, LayoutDashboard, LogOut, GraduationCap,
  User, Award, BookOpen, Layers, Calendar, Check, Mail, Sparkles, CreditCard
} from 'lucide-react';

export function Header() {
  const { path, navigate } = useRouter();
  const { userId, profile, signOut } = useAuth();
  const { theme, toggle } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [email, setEmail] = useState<string>('');
  const [displayNameInput, setDisplayNameInput] = useState('');
  const [savingName, setSavingName] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const isAdmin = profile?.role === 'instructor';
  const showMainNav = !userId || isAdmin;

  useEffect(() => {
    if (!userId) {
      setEmail('');
      return;
    }
    supabase.auth.getUser().then(({ data }) => {
      setEmail(data.user?.email ?? '');
    });
  }, [userId]);

  useEffect(() => {
    setDisplayNameInput(profile?.display_name || '');
  }, [profile?.display_name]);

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId || !displayNameInput.trim()) return;
    setSavingName(true);
    await supabase.from('profiles').update({ display_name: displayNameInput.trim() }).eq('id', userId);
    setSavingName(false);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  const handleSignOut = async () => {
    setDrawerOpen(false);
    setMenuOpen(false);
    await signOut();
    navigate('/');
  };

  const navLink = (to: string, label: string) => (
    <Link
      to={to}
      onClick={() => setMenuOpen(false)}
      className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
        path === to ? 'text-teal-600 dark:text-teal-400' : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
      }`}
    >
      {label}
    </Link>
  );

  const displayName = displayNameInput || profile?.display_name || email.split('@')[0] || 'Student';

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/80 backdrop-blur-lg dark:border-slate-800 dark:bg-[#0b1120]/80">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link to={isAdmin || !userId ? '/' : '/dashboard'} className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-600 text-white shadow-sm">
              <Code2 size={20} />
            </span>
            <span className="text-lg font-extrabold tracking-tight">
              CodeCraft<span className="text-teal-600 dark:text-teal-400">Academy</span>
            </span>
          </Link>

          {showMainNav && (
            <nav className="hidden items-center gap-1 md:flex">
              {isAdmin && navLink('/', 'Home')}
              {navLink('/courses', 'Courses')}
              {navLink('/tracks', 'Tracks')}
              {navLink('/pricing', 'Pricing')}
              {navLink('/mentorship', 'Mentorship')}
            </nav>
          )}

          <div className="flex items-center gap-2">
            <button onClick={toggle} className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800" aria-label="Toggle theme">
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>

            {userId ? (
              isAdmin ? (
                <div className="hidden items-center gap-2 md:flex">
                  <Link
                    to="/admin"
                    className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-semibold transition ${
                      path.startsWith('/admin')
                        ? 'border-teal-600 bg-teal-600 text-white shadow-sm'
                        : 'border-slate-300 bg-white text-slate-800 hover:border-teal-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                    }`}
                  >
                    <LayoutDashboard size={15} />
                    Admin
                  </Link>
                  <button
                    onClick={handleSignOut}
                    className="rounded-xl border border-slate-300 bg-white p-2 text-slate-600 transition hover:border-rose-400 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                    title="Sign out"
                    aria-label="Sign out"
                  >
                    <LogOut size={16} />
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setDrawerOpen(true)}
                  className="flex items-center gap-2.5 rounded-full border border-slate-200 bg-white py-1 pl-1.5 pr-3 text-sm font-medium shadow-sm transition hover:border-teal-400 dark:border-slate-700 dark:bg-slate-900"
                  aria-label="Open profile sidebar"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-teal-50 text-teal-600 dark:bg-teal-950/80 dark:text-teal-400">
                    <User size={16} />
                  </span>
                  <span className="hidden max-w-[120px] truncate sm:inline">{displayName}</span>
                </button>
              )
            ) : (
              <div className="hidden items-center gap-2 md:flex">
                <Link to="/signin" className="btn-secondary !px-4 !py-2">Sign in</Link>
                <Link to="/signup" className="btn-primary !px-4 !py-2">
                  <GraduationCap size={16} />
                  Start learning
                </Link>
              </div>
            )}

            {showMainNav && (
              <button className="rounded-lg p-2 md:hidden" onClick={() => setMenuOpen(!menuOpen)} aria-label="Menu">
                {menuOpen ? <X size={20} /> : <Menu size={20} />}
              </button>
            )}
          </div>
        </div>

        {showMainNav && menuOpen && (
          <div className="border-t border-slate-200 px-4 py-3 md:hidden dark:border-slate-800">
            <nav className="flex flex-col gap-1">
              {isAdmin && navLink('/', 'Home')}
              {navLink('/courses', 'Courses')}
              {navLink('/tracks', 'Tracks')}
              {navLink('/pricing', 'Pricing')}
              {navLink('/mentorship', 'Mentorship')}
              {isAdmin ? (
                <>
                  {navLink('/admin', 'Admin Dashboard')}
                  <button
                    onClick={handleSignOut}
                    className="mt-1 flex items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium text-rose-600 dark:text-rose-400"
                  >
                    <LogOut size={15} /> Sign out
                  </button>
                </>
              ) : (
                <>
                  <button className="btn-secondary mt-2" onClick={() => { setMenuOpen(false); navigate('/signin'); }}>Sign in</button>
                  <button className="btn-primary mt-2" onClick={() => { setMenuOpen(false); navigate('/signup'); }}>Start learning</button>
                </>
              )}
            </nav>
          </div>
        )}
      </header>
      {/* Slide-over Profile Sidebar (Students Only) */}
      {userId && !isAdmin && drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs transition-opacity"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative z-10 flex h-full w-full max-w-sm flex-col border-l border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            {/* Sidebar Header */}
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 dark:border-slate-800">
              <span className="text-sm font-bold uppercase tracking-wider text-slate-400">
                Student Profile
              </span>
              <button
                onClick={() => setDrawerOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                aria-label="Close profile sidebar"
              >
                <X size={18} />
              </button>
            </div>

            {/* Sidebar Body */}
            <div className="flex-1 space-y-6 overflow-y-auto p-6">
              {/* Identity Card */}
              <div className="flex items-center gap-4 rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/60">
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-teal-600 text-white shadow-md">
                  <User size={26} />
                </span>
                <div className="min-w-0 flex-1">
                  <h2 className="truncate text-base font-extrabold">{displayName}</h2>
                  {email && (
                    <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-slate-500 dark:text-slate-400">
                      <Mail size={12} className="shrink-0" /> {email}
                    </p>
                  )}
                  <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-teal-100 px-2.5 py-0.5 text-[11px] font-semibold text-teal-800 dark:bg-teal-950 dark:text-teal-300">
                    <Sparkles size={12} /> Student Member
                  </span>
                </div>
              </div>

              {/* Editable Display Name */}
              <form onSubmit={handleSaveName} className="space-y-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Display Name
                </label>
                <div className="flex gap-2">
                  <input
                    className="input !py-2 text-sm"
                    value={displayNameInput}
                    onChange={(e) => setDisplayNameInput(e.target.value)}
                    placeholder="Your name"
                  />
                  <button type="submit" disabled={savingName} className="btn-secondary shrink-0 !px-3 !py-2 text-xs">
                    {savedNotice ? <Check size={15} className="text-emerald-500" /> : savingName ? '…' : 'Save'}
                  </button>
                </div>
              </form>

              {/* Quick Navigation Links */}
              <div className="space-y-1">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Navigation
                </p>
                <Link
                  to="/dashboard"
                  onClick={() => setDrawerOpen(false)}
                  className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <LayoutDashboard size={17} className="text-teal-600" />
                  My Learning Dashboard
                </Link>
                <Link
                  to="/courses"
                  onClick={() => setDrawerOpen(false)}
                  className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <BookOpen size={17} className="text-teal-600" />
                  Browse All Courses
                </Link>
                <Link
                  to="/tracks"
                  onClick={() => setDrawerOpen(false)}
                  className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <Layers size={17} className="text-teal-600" />
                  Career Tracks
                </Link>
                <Link
                  to="/pricing"
                  onClick={() => setDrawerOpen(false)}
                  className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <CreditCard size={17} className="text-teal-600" />
                  Plans & Pricing
                </Link>
                <Link
                  to="/certificates"
                  onClick={() => setDrawerOpen(false)}
                  className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <Award size={17} className="text-teal-600" />
                  My Certificates
                </Link>
                <Link
                  to="/mentorship"
                  onClick={() => setDrawerOpen(false)}
                  className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <Calendar size={17} className="text-teal-600" />
                  1-on-1 Mentorship
                </Link>
              </div>
            </div>

            {/* Sidebar Footer: Sign Out */}
            <div className="border-t border-slate-100 p-5 dark:border-slate-800">
              <button
                onClick={handleSignOut}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-600 transition hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-400 dark:hover:bg-rose-950/70"
              >
                <LogOut size={16} />
                Sign out 
              </button>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}

export function Footer() {
  const { userId, profile } = useAuth();
  const isAdmin = profile?.role === 'instructor';
  const showFooterNav = !userId || isAdmin;

  return (
    <footer className="border-t border-slate-200 py-10 dark:border-slate-800">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 px-4 sm:px-6 md:flex-row">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-600 text-white">
            <Code2 size={16} />
          </span>
          <span className="font-bold">CodeCraft Academy</span>
        </div>
        {showFooterNav && (
          <nav className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-slate-500 dark:text-slate-400">
            <Link to="/courses" className="hover:text-teal-600 dark:hover:text-teal-400">Courses</Link>
            <Link to="/tracks" className="hover:text-teal-600 dark:hover:text-teal-400">Tracks</Link>
            <Link to="/pricing" className="hover:text-teal-600 dark:hover:text-teal-400">Pricing</Link>
            <Link to="/mentorship" className="hover:text-teal-600 dark:hover:text-teal-400">Mentorship</Link>
          </nav>
        )}
        <p className="text-sm text-slate-400 dark:text-slate-500">© {new Date().getFullYear()} CodeCraft Academy. All rights reserved.</p>
      </div>
    </footer>
  );
}
