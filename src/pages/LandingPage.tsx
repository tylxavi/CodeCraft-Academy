import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from '@/lib/router';
import {
  Globe, CheckCircle2, PlayCircle, MonitorPlay, Terminal, Award,
  Users, ArrowRight, Sparkles, ShieldCheck, Zap, Laptop, FolderGit2, Check,
} from 'lucide-react';

function RevealOnScroll({
  children,
  delay = 0,
  className = '',
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.14 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`transition-all duration-700 ease-out ${
        visible
          ? 'translate-y-0 scale-100 opacity-100'
          : 'translate-y-8 scale-[0.97] opacity-0'
      } ${className}`}
    >
      {children}
    </div>
  );
}

const DEMO_CODE = `<!DOCTYPE html>
<html>
  <body>
    <h1 style="color: #0d9488">
      Hello, world!
    </h1>
    <p>I am learning to code.</p>
    <button>Ship App </button>
  </body>
</html>`;

function LiveAnimatedSandbox() {
  const [charCount, setCharCount] = useState(0);
  const [status, setStatus] = useState<'typing' | 'running' | 'done'>('typing');
  const [cycle, setCycle] = useState(0);

  useEffect(() => {
    setCharCount(0);
    setStatus('typing');

    let index = 0;
    let runTimer: ReturnType<typeof setTimeout> | null = null;
    let loopTimer: ReturnType<typeof setTimeout> | null = null;

    const typeInterval = setInterval(() => {
      index += 1;
      if (index >= DEMO_CODE.length) {
        setCharCount(DEMO_CODE.length);
        clearInterval(typeInterval);
        setStatus('running');
        runTimer = setTimeout(() => {
          setStatus('done');
          loopTimer = setTimeout(() => {
            setCycle((c) => c + 1);
          }, 10000);
        }, 800);
      } else {
        setCharCount(index);
      }
    }, 55);

    return () => {
      clearInterval(typeInterval);
      if (runTimer) clearTimeout(runTimer);
      if (loopTimer) clearTimeout(loopTimer);
    };
  }, [cycle]);

  return (
    <div className="card card-pop overflow-hidden border-slate-300/90 p-0 shadow-2xl dark:border-slate-700">
      {/* Editor Window Header */}
      <div className="flex items-center border-b border-slate-200 bg-slate-100 px-4 py-3 dark:border-slate-800 dark:bg-slate-950">
        <div className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-full bg-rose-400" />
          <span className="h-3 w-3 rounded-full bg-amber-400" />
          <span className="h-3 w-3 rounded-full bg-emerald-400" />
          <span className="ml-2 text-xs font-medium text-slate-500 code-font dark:text-slate-400">
            lesson-01/index.html
          </span>
        </div>
      </div>

      {/* Live Typing Code Pane */}
      <pre className="code-font min-h-[215px] overflow-x-auto bg-white p-5 text-[13px] leading-relaxed text-slate-800 dark:bg-slate-900 dark:text-slate-200">
        {DEMO_CODE.slice(0, charCount)}
        {status !== 'done' && (
          <span className="animate-cursor ml-0.5 inline-block h-4 w-2 bg-teal-500 align-middle" />
        )}
      </pre>

      {/* Clean Preview Window (Completely empty until code finishes) */}
      <div className="border-t border-slate-200 bg-slate-100/90 p-5 dark:border-slate-800 dark:bg-slate-950/70">
        <div className="mb-2.5 flex items-center justify-between">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
            Preview
          </p>
          {status === 'done' && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300">
              <Check size={12} /> Rendered
            </span>
          )}
        </div>

        <div className="min-h-[126px] rounded-xl border-2 border-slate-300/90 bg-white p-5 shadow-inner dark:border-slate-700 dark:bg-slate-900">
          {status === 'done' && (
            <div className="animate-fade-up">
              <h3 className="text-2xl font-extrabold text-teal-600 dark:text-teal-400">
                Hello, world!
              </h3>
              <p className="mt-1 text-sm font-medium text-slate-700 dark:text-slate-200">
                I am learning to code.
              </p>
              <span className="mt-3.5 inline-block rounded-lg bg-teal-600 px-4 py-1.5 text-xs font-bold text-white shadow-md shadow-teal-600/25">
                Ship App 
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="animate-glow absolute -top-40 left-1/2 h-[500px] w-[900px] -translate-x-1/2 rounded-full bg-teal-400/20 blur-3xl dark:bg-teal-500/15" />
        <div className="animate-float absolute right-0 top-40 h-72 w-72 rounded-full bg-sky-400/15 blur-3xl" />
      </div>
      <div className="mx-auto max-w-7xl px-4 pb-20 pt-16 sm:px-6 sm:pt-24 lg:grid lg:grid-cols-2 lg:items-center lg:gap-16">
        <div className="animate-fade-up">
          <span className="badge bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300">
            <Sparkles size={13} />
            Interactive, in-browser coding lessons
          </span>
          <h1 className="mt-5 text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
            Learn to code by <span className="bg-gradient-to-r from-teal-500 to-sky-500 bg-clip-text text-transparent">actually coding</span>
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-slate-600 dark:text-slate-300">
            Structured coding paths take you from your first HTML tag to a deployed full-stack product — with a live sandbox in every lesson, real quizzes, and personal mentorship when you need it.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/signup" className="btn-primary transition-transform hover:-translate-y-0.5">
              Start learning free
              <ArrowRight size={16} />
            </Link>
            <Link to="/courses/html-css-basics/lessons/your-first-page" className="btn-secondary transition-transform hover:-translate-y-0.5">
              <PlayCircle size={16} />
              Try a free lesson
            </Link>
          </div>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5"><CheckCircle2 size={15} className="text-teal-500" /> Free previews included</span>
            <span className="inline-flex items-center gap-1.5"><ShieldCheck size={15} className="text-teal-500" /> Certificates on completion</span>
            <span className="inline-flex items-center gap-1.5"><Zap size={15} className="text-teal-500" /> No setup required</span>
          </div>
        </div>

        <div className="mt-14 lg:mt-0">
          <LiveAnimatedSandbox />
        </div>
      </div>
    </section>
  );
}

function Stats() {
  const stats = [
    { icon: MonitorPlay, value: '120+', label: 'Hands-on lessons' },
    { icon: Terminal, value: '60+', label: 'Live coding labs' },
    { icon: Award, value: '5', label: 'Career tracks' },
    { icon: Users, value: '1-on-1', label: 'Mentorship sessions' },
  ];
  return (
    <section className="border-y border-slate-200 bg-white/60 py-10 dark:border-slate-800 dark:bg-slate-900/40">
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-4 sm:px-6 md:grid-cols-4">
        {stats.map((s, idx) => (
          <RevealOnScroll key={s.label} delay={idx * 90}>
            <div className="flex items-center gap-3 rounded-xl p-2 transition-transform duration-300 hover:scale-105">
              <span className="rounded-xl bg-teal-50 p-2.5 text-teal-600 dark:bg-teal-950/60 dark:text-teal-300"><s.icon size={20} /></span>
              <div>
                <p className="text-xl font-extrabold">{s.value}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{s.label}</p>
              </div>
            </div>
          </RevealOnScroll>
        ))}
      </div>
    </section>
  );
}

function LearningPath() {
  const stages = [
    {
      icon: Globe,
      title: 'Follow a clear roadmap',
      body: 'Start with a sequenced curriculum matched to your goal — from front-end foundations to back-end APIs and full-stack apps.',
    },
    {
      icon: Terminal,
      title: 'Code directly in the browser',
      body: 'Every lesson pairs a focused guide with an instant sandbox. Write real code, press Run, and see live results immediately.',
    },
    {
      icon: Award,
      title: 'Ship projects & earn proof',
      body: 'Pass hands-on checkpoint quizzes, build portfolio-grade applications, and unlock verifiable completion certificates.',
    },
  ];
  return (
    <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
      <RevealOnScroll>
        <div className="mx-auto max-w-2xl text-center">
          <span className="badge bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300">
            <Sparkles size={13} /> The CodeCraft method
          </span>
          <h2 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">Your path to job-ready code</h2>
          <p className="mt-3 text-slate-600 dark:text-slate-300">
            A focused, step-by-step system designed to take you from beginner syntax to shipping real software with confidence.
          </p>
        </div>
      </RevealOnScroll>

      <div className="mt-12 grid gap-8 md:grid-cols-3">
        {stages.map((s, i) => (
          <RevealOnScroll key={s.title} delay={i * 130}>
            <div className="card card-pop relative p-7 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-600 text-white shadow-lg shadow-teal-600/20">
                <s.icon size={26} />
              </div>
              <span className="absolute right-5 top-5 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-400 dark:bg-slate-800">
                0{i + 1}
              </span>
              <h3 className="mt-5 text-lg font-bold">{s.title}</h3>
              <p className="mx-auto mt-2 max-w-xs text-sm text-slate-600 dark:text-slate-300">{s.body}</p>
            </div>
          </RevealOnScroll>
        ))}
      </div>
    </section>
  );
}
function WhyCodeCraft() {
  const pillars = [
    {
      icon: Laptop,
      title: 'Zero local setup',
      body: 'Start coding immediately from any browser with instant live previews and console feedback—no heavy software installs.',
    },
    {
      icon: CheckCircle2,
      title: 'Checkpoint quizzes & labs',
      body: 'Every concept is backed by interactive coding challenges and checkpoint quizzes so knowledge sticks.',
    },
    {
      icon: ShieldCheck,
      title: 'Saved progress & milestones',
      body: 'Your completed lessons, quiz scores, and earned certificates stay organized in your student workspace.',
    },
  ];
  return (
    <section className="border-y border-slate-200 bg-white/60 py-20 dark:border-slate-800 dark:bg-slate-900/40">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <RevealOnScroll>
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Built for practical fluency</h2>
            <p className="mt-3 text-slate-600 dark:text-slate-300">
              Stop watching hours of passive videos without writing code. Practice inside a real environment from minute one.
            </p>
          </div>
        </RevealOnScroll>

        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {pillars.map((p, idx) => (
            <RevealOnScroll key={p.title} delay={idx * 130}>
              <div className="card card-pop h-full p-6">
                <span className="inline-flex rounded-xl bg-teal-50 p-3 text-teal-600 dark:bg-teal-950/60 dark:text-teal-300">
                  <p.icon size={22} />
                </span>
                <h3 className="mt-4 text-lg font-bold">{p.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{p.body}</p>
              </div>
            </RevealOnScroll>
          ))}
        </div>
      </div>
    </section>
  );
}

function ProjectsShowcase() {
  const projects = [
    {
      tag: 'Frontend Lab',
      title: 'Responsive Portfolio & UI Kit',
      description: 'Build semantic layouts, responsive grids, and interactive dark-mode components from scratch.',
      stack: ['HTML5', 'CSS Grid', 'JavaScript'],
    },
    {
      tag: 'Backend Lab',
      title: 'Authenticated REST API',
      description: 'Architect secure endpoints, validate requests, and connect a relational database with clean SQL queries.',
      stack: ['Node.js', 'Express', 'PostgreSQL'],
    },
    {
      tag: 'Capstone Build',
      title: 'Full-Stack SaaS Application',
      description: 'Combine user authentication, live database state, and payment workflows into a production-ready web app.',
      stack: ['React', 'APIs', 'Deployment'],
    },
  ];

  return (
    <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
      <RevealOnScroll>
        <div className="mx-auto max-w-2xl text-center">
          <span className="badge bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300">
            <FolderGit2 size={13} /> Hands-on portfolio
          </span>
          <h2 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">Real projects you will build</h2>
          <p className="mt-3 text-slate-600 dark:text-slate-300">
            Graduate with working software in your portfolio instead of just completed video checklists.
          </p>
        </div>
      </RevealOnScroll>

      <div className="mt-12 grid gap-6 md:grid-cols-3">
        {projects.map((proj, idx) => (
          <RevealOnScroll key={proj.title} delay={idx * 130}>
            <div className="card card-pop flex h-full flex-col justify-between p-6">
              <div>
                <span className="inline-block rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-semibold text-teal-700 dark:bg-teal-950/60 dark:text-teal-300">
                  {proj.tag}
                </span>
                <h3 className="mt-3 text-lg font-bold">{proj.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{proj.description}</p>
              </div>
              <div className="mt-6 flex flex-wrap gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
                {proj.stack.map((tech) => (
                  <span key={tech} className="rounded-md bg-slate-100 px-2 py-1 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {tech}
                  </span>
                ))}
              </div>
            </div>
          </RevealOnScroll>
        ))}
      </div>
    </section>
  );
}

function CTA() {
  return (
    <section className="mx-auto max-w-7xl px-4 pb-24 sm:px-6">
      <RevealOnScroll>
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-teal-600 to-sky-700 px-8 py-16 text-center shadow-xl">
          <div className="pointer-events-none absolute inset-0 opacity-20">
            <div className="absolute -left-10 -top-10 h-64 w-64 rounded-full bg-white/30 blur-3xl" />
            <div className="absolute -bottom-16 -right-10 h-72 w-72 rounded-full bg-white/20 blur-3xl" />
          </div>
          <h2 className="relative text-3xl font-extrabold tracking-tight text-white sm:text-4xl">Your first lesson is free</h2>
          <p className="relative mx-auto mt-3 max-w-xl text-teal-50">
            Open the sandbox, write your first line of HTML, and press Run. It takes about fifteen minutes — and it might change your career.
          </p>
          <div className="relative mt-8 flex flex-wrap justify-center gap-3">
            <Link to="/courses/html-css-basics/lessons/your-first-page" className="btn-primary bg-white !text-teal-700 hover:bg-teal-50">
              <PlayCircle size={17} />
              Start the free lesson
            </Link>
            <Link to="/signup" className="btn-secondary border-white/40 bg-transparent text-white hover:bg-white/10">
              Create free account
            </Link>
          </div>
        </div>
      </RevealOnScroll>
    </section>
  );
}

export function LandingPage() {
  return (
    <>
      <Hero />
      <Stats />
      <LearningPath />
      <WhyCodeCraft />
      <ProjectsShowcase />
      <CTA />
    </>
  );
}
