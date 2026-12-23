import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  ArrowDown,
  ArrowRight,
  Briefcase,
  CheckCircle2,
  Code2,
  Flag,
  Lightbulb,
  Moon,
  Receipt,
  ShieldCheck,
  Sparkles,
  Sun,
  User,
  Users
} from 'lucide-react';
import { systemApi } from '../services/api';
import { useTheme } from '../context/ThemeContext';
import { getHomeRouteForRole, useAuth } from '../context/AuthContext';
import { SwipeTabs } from '../components/ui/MotionPrimitives';

const ROLE_PREVIEWS = {
  client: {
    id: 'client',
    label: 'Client',
    icon: User,
    headline: 'Your own simple project tracker',
    subtitle:
      'No confusing tools or endless emails. Share your idea, watch each phase finish, and review bills in one clean page.',
    accent: 'from-emerald-500/20 to-teal-500/5 text-emerald-500 dark:text-emerald-400',
    ctaLabel: 'Create Client Account',
    ctaTo: '/register',
    badge: 'Client View (/portal)',
    stats: [
      { label: 'My Projects', value: '2 Active' },
      { label: 'Next Demo', value: 'In 4 days' },
      { label: 'Paid to Date', value: '$18,500' }
    ],
    items: [
      { title: 'Submit a new project idea', status: 'Easy Form', done: true },
      { title: 'See Phase 1 design progress', status: 'Completed', done: true },
      { title: 'Approve invoice & leave feedback', status: 'Ready', done: false }
    ]
  },
  admin: {
    id: 'admin',
    label: 'Admin',
    icon: ShieldCheck,
    headline: 'The whole business at a glance',
    subtitle:
      'Approve new client requests, turn them into deals, assign your team, and keep payments and milestones moving smoothly.',
    accent: 'from-indigo-500/20 to-violet-500/5 text-indigo-500 dark:text-indigo-400',
    ctaLabel: 'Open Admin Console',
    ctaTo: '/login',
    badge: 'Admin View (/dashboard)',
    stats: [
      { label: 'Clients', value: '100 Total' },
      { label: 'Active Deals', value: '$1.84M' },
      { label: 'Pending Scopes', value: '12 New' }
    ],
    items: [
      { title: 'Approve incoming client request', status: '1-Click', done: true },
      { title: 'Add developer & generate login', status: 'Built-in', done: true },
      { title: 'Track invoices & team payroll', status: 'Live', done: false }
    ]
  },
  developer: {
    id: 'developer',
    label: 'Developer',
    icon: Code2,
    headline: 'Focus on building great software',
    subtitle:
      'See only the projects and tasks assigned to you, update your progress in one click, and log daily attendance effortlessly.',
    accent: 'from-sky-500/20 to-cyan-500/5 text-sky-500 dark:text-sky-400',
    ctaLabel: 'Developer Sign In',
    ctaTo: '/login',
    badge: 'Developer View (/developer)',
    stats: [
      { label: 'Assigned Projects', value: '3 Active' },
      { label: 'Tasks Done', value: '14 / 18' },
      { label: 'Attendance', value: 'Present' }
    ],
    items: [
      { title: 'Check today’s assigned tasks', status: 'In Progress', done: true },
      { title: 'Mark completed work for review', status: '1-Click', done: true },
      { title: 'Log daily work attendance', status: 'Daily', done: false }
    ]
  }
};

const HOW_IT_WORKS = [
  {
    step: '1',
    title: 'Submit Your Idea',
    description:
      'Tell us what you want to build in plain language—add a rough budget, timeline, or document link. No technical jargon needed.',
    icon: Lightbulb,
    tone: 'from-indigo-500/20 to-violet-500/5 text-indigo-500 dark:text-indigo-400'
  },
  {
    step: '2',
    title: 'Track Milestones',
    description:
      'Once approved, your project is split into clear phases. Watch real progress move from In Progress to Ready for Demo.',
    icon: Flag,
    tone: 'from-sky-500/20 to-cyan-500/5 text-sky-500 dark:text-sky-400'
  },
  {
    step: '3',
    title: 'Review & Pay',
    description:
      'Preview completed work, view transparent invoices with payment history, and leave a quick star rating for the team.',
    icon: Receipt,
    tone: 'from-emerald-500/20 to-teal-500/5 text-emerald-500 dark:text-emerald-400'
  }
];

const SIMPLE_BENEFITS = [
  {
    title: 'No guesswork on progress',
    description: 'Every project shows exactly what is done, what is next, and when it is due.',
    icon: CheckCircle2
  },
  {
    title: 'Clear roles for everyone',
    description: 'Clients, Admins, and Developers each get a clean workspace built just for them.',
    icon: Users
  },
  {
    title: 'Honest, organized billing',
    description: 'Deals, milestones, invoices, and payments stay linked so nothing gets lost.',
    icon: Briefcase
  },
  {
    title: 'Safe & simple access',
    description: 'Self-service signup for clients, admin-created logins for developers, and password reset.',
    icon: ShieldCheck
  }
];

const ROLE_TABS = [
  { id: 'client', label: 'Client', icon: User },
  { id: 'admin', label: 'Admin', icon: ShieldCheck },
  { id: 'developer', label: 'Developer', icon: Code2 }
];

const fadeUp = {
  hidden: { opacity: 0, y: 22 },
  visible: (i = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, delay: i * 0.08, ease: [0.22, 1, 0.36, 1] }
  })
};

export function LandingPage() {
  const { theme, toggleTheme } = useTheme();
  const { isAuthenticated, user } = useAuth();
  const [roleTab, setRoleTab] = useState('client');
  const [apiHealth, setApiHealth] = useState({ checked: false, online: false });

  useEffect(() => {
    let mounted = true;
    systemApi
      .getStatus()
      .then((res) => {
        if (mounted) setApiHealth({ checked: true, online: Boolean(res?.success) });
      })
      .catch(() => {
        if (mounted) setApiHealth({ checked: true, online: false });
      });
    return () => {
      mounted = false;
    };
  }, []);

  const currentRole = ROLE_PREVIEWS[roleTab] || ROLE_PREVIEWS.client;
  const primaryCtaTo = isAuthenticated ? getHomeRouteForRole(user?.role) : '/register';
  const primaryCtaLabel = isAuthenticated ? 'Open My Workspace' : 'Get Started Free';

  const scrollToHowItWorks = () => {
    document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="relative min-h-screen overflow-x-clip bg-zinc-50 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100">
      {/* Gentle drifting hero glow orbs (GPU transform only) */}
      <div className="pointer-events-none fixed inset-0 -z-0 overflow-hidden">
        <div className="animate-orb absolute -top-24 left-[8%] h-80 w-80 rounded-full bg-indigo-500/20 blur-3xl dark:bg-indigo-500/25" />
        <div className="animate-orb-slow absolute right-[6%] top-20 h-96 w-96 rounded-full bg-violet-500/15 blur-3xl dark:bg-violet-600/20" />
        <div className="animate-orb absolute bottom-20 left-[38%] h-72 w-72 rounded-full bg-emerald-500/10 blur-3xl dark:bg-emerald-500/10" />
      </div>

      {/* Navbar */}
      <header className="sticky top-0 z-40 border-b border-zinc-200/70 bg-white/75 backdrop-blur-xl dark:border-zinc-800/70 dark:bg-zinc-950/75">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5 group">
            <motion.div
              whileHover={{ rotate: 8, scale: 1.05 }}
              transition={{ type: 'spring', stiffness: 400, damping: 20 }}
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-glow"
            >
              <Activity className="h-5 w-5" />
            </motion.div>
            <span className="text-base font-bold tracking-tight">StackPulse</span>
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-medium text-zinc-600 dark:text-zinc-400 md:flex">
            <button
              type="button"
              onClick={scrollToHowItWorks}
              className="transition-colors hover:text-zinc-900 dark:hover:text-white"
            >
              How It Works
            </button>
            <a href="#roles" className="transition-colors hover:text-zinc-900 dark:hover:text-white">
              Who It&apos;s For
            </a>
            <a href="#benefits" className="transition-colors hover:text-zinc-900 dark:hover:text-white">
              Why StackPulse
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <div className="hidden items-center gap-1.5 rounded-full border border-zinc-200 bg-white/80 px-2.5 py-1 text-[11px] font-medium dark:border-zinc-800 dark:bg-zinc-900/80 sm:flex">
              <span
                className={`h-2 w-2 rounded-full ${
                  !apiHealth.checked
                    ? 'animate-pulse bg-zinc-400'
                    : apiHealth.online
                    ? 'bg-emerald-500'
                    : 'bg-amber-500'
                }`}
              />
              <span className="text-zinc-600 dark:text-zinc-300">
                {!apiHealth.checked ? 'Connecting...' : apiHealth.online ? 'Ready' : 'Offline Preview'}
              </span>
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-200 bg-white text-zinc-600 transition-colors hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <Link to="/login" className="btn-secondary hidden px-3.5 py-2 text-xs sm:inline-flex">
              Sign In
            </Link>
            <Link to={primaryCtaTo} className="btn-primary px-3.5 py-2 text-xs">
              {isAuthenticated ? 'Dashboard' : 'Get Started'}
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative z-10 mx-auto max-w-6xl px-4 pb-20 pt-14 sm:px-6 sm:pt-20 lg:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="inline-flex items-center gap-2 rounded-full border border-indigo-500/25 bg-indigo-500/10 px-3.5 py-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Welcome to StackPulse — simple &amp; stress-free
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.06 }}
              className="mt-5 text-4xl font-extrabold tracking-tight text-zinc-900 dark:text-white sm:text-5xl lg:leading-[1.12]"
            >
              Manage software projects from{' '}
              <span className="bg-gradient-to-r from-indigo-500 via-violet-500 to-emerald-500 bg-clip-text text-transparent">
                idea to payment
              </span>{' '}
              in one simple place.
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.12 }}
              className="mt-5 max-w-lg text-base leading-relaxed text-zinc-600 dark:text-zinc-400 sm:text-lg"
            >
              Whether you&apos;re a client starting a new app, an admin running the team, or a
              developer checking today&apos;s tasks—StackPulse keeps everyone on the same page.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.18 }}
              className="mt-8 flex flex-wrap items-center gap-3.5"
            >
              <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.98 }}>
                <Link
                  to={primaryCtaTo}
                  className="btn-primary animate-cta-pulse bg-gradient-to-r from-indigo-600 to-violet-600 px-7 py-3.5 text-sm font-semibold hover:from-indigo-500 hover:to-violet-500"
                >
                  {primaryCtaLabel}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </motion.div>

              <button
                type="button"
                onClick={scrollToHowItWorks}
                className="btn-secondary px-6 py-3.5 text-sm"
              >
                See How It Works
                <ArrowDown className="h-4 w-4" />
              </button>
            </motion.div>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.3 }}
              className="mt-4 text-xs text-zinc-500 dark:text-zinc-400"
            >
              Already have an account?{' '}
              <Link
                to="/login"
                className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
              >
                Sign In here
              </Link>
              . New clients can create a free account in under 1 minute.
            </motion.p>
          </div>

          {/* Floating Live Dashboard Preview Card */}
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.65, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-6"
          >
            <div className="animate-float glass-card overflow-hidden p-2 shadow-glow">
              <div className="rounded-xl border border-zinc-200/80 bg-white p-5 dark:border-zinc-800/80 dark:bg-zinc-950/90">
                <div className="flex items-center justify-between border-b border-zinc-200/70 pb-3.5 dark:border-zinc-800/70">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                    <span className="ml-2 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                      Live Workspace Snapshot
                    </span>
                  </div>
                  <span className="rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                    On Track
                  </span>
                </div>

                <div className="mt-4 space-y-3">
                  <div className="rounded-xl border border-zinc-200/70 bg-zinc-50/80 p-3.5 dark:border-zinc-800/70 dark:bg-zinc-900/60">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-zinc-800 dark:text-zinc-100">
                        Website Redesign Project
                      </span>
                      <span className="font-bold text-indigo-500 tabular-nums">75%</span>
                    </div>
                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
                      <motion.div
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: 0.75 }}
                        transition={{ duration: 1.1, delay: 0.4, ease: [0.22, 1, 0.36, 1] }}
                        style={{ transformOrigin: 'left' }}
                        className="h-full w-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2.5">
                    {[
                      { label: 'Step 1', title: 'Idea Approved', color: 'text-emerald-500' },
                      { label: 'Step 2', title: 'In Demo', color: 'text-violet-500' },
                      { label: 'Step 3', title: 'Invoice Paid', color: 'text-indigo-500' }
                    ].map((card) => (
                      <div
                        key={card.label}
                        className="rounded-xl border border-zinc-200/70 bg-zinc-50/60 p-3 text-center dark:border-zinc-800/70 dark:bg-zinc-900/50"
                      >
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                          {card.label}
                        </p>
                        <p className={`mt-1 text-xs font-bold ${card.color}`}>{card.title}</p>
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center justify-between rounded-xl bg-gradient-to-r from-indigo-500/10 via-violet-500/10 to-emerald-500/10 px-4 py-3 text-xs">
                    <span className="flex items-center gap-2 font-medium text-zinc-700 dark:text-zinc-200">
                      <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                      Everything updated automatically
                    </span>
                    <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                      24/7 Access
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* How It Works in 3 Steps */}
      <section
        id="how-it-works"
        className="relative z-10 border-t border-zinc-200/70 bg-white/50 py-20 dark:border-zinc-800/70 dark:bg-zinc-900/30"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.25 }}
            variants={fadeUp}
            className="mx-auto max-w-2xl text-center"
          >
            <p className="text-xs font-semibold uppercase tracking-widest text-indigo-500">
              Simple 3-Step Flow
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-zinc-900 dark:text-white">
              How It Works in 3 Steps
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
              No training required. Just follow three clear steps from start to finish.
            </p>
          </motion.div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {HOW_IT_WORKS.map((item, idx) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={item.step}
                  custom={idx}
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true, amount: 0.25 }}
                  variants={fadeUp}
                  whileHover={{ y: -6 }}
                  transition={{ type: 'spring', stiffness: 320, damping: 24 }}
                  className="surface-card relative p-6 hover:border-indigo-500/40"
                >
                  <div className="flex items-center justify-between">
                    <div
                      className={`inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${item.tone}`}
                    >
                      <Icon className="h-6 w-6" />
                    </div>
                    <span className="font-mono text-2xl font-extrabold text-zinc-200 dark:text-zinc-800">
                      0{item.step}
                    </span>
                  </div>
                  <h3 className="mt-5 text-lg font-bold text-zinc-900 dark:text-white">
                    {item.step}. {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                    {item.description}
                  </p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Interactive Role Preview Toggle */}
      <section
        id="roles"
        className="relative z-10 mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:px-8"
      >
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.25 }}
          variants={fadeUp}
          className="flex flex-col items-center text-center"
        >
          <p className="text-xs font-semibold uppercase tracking-widest text-indigo-500">
            Interactive Preview
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-zinc-900 dark:text-white">
            Pick your role to see what you get
          </h2>
          <p className="mt-2 max-w-xl text-sm text-zinc-600 dark:text-zinc-400">
            Tap any tab below to preview the exact screen waiting for you after login.
          </p>

          <div className="mt-6">
            <SwipeTabs
              tabs={ROLE_TABS}
              activeTab={roleTab}
              onChange={setRoleTab}
              layoutId="landing-role-pill"
            />
          </div>
        </motion.div>

        <div className="mt-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentRole.id}
              initial={{ opacity: 0, y: 14, scale: 0.99 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.99 }}
              transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
              className="glass-card grid items-center gap-8 p-6 sm:p-8 lg:grid-cols-12"
            >
              <div className="lg:col-span-6">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full bg-gradient-to-br px-3 py-1 text-xs font-semibold ${currentRole.accent}`}
                >
                  {currentRole.badge}
                </span>
                <h3 className="mt-4 text-2xl font-bold tracking-tight text-zinc-900 dark:text-white">
                  {currentRole.headline}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                  {currentRole.subtitle}
                </p>

                <div className="mt-6 grid grid-cols-3 gap-3">
                  {currentRole.stats.map((s) => (
                    <div
                      key={s.label}
                      className="rounded-xl border border-zinc-200/80 bg-zinc-50/80 p-3 dark:border-zinc-800/80 dark:bg-zinc-900/60"
                    >
                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400">{s.label}</p>
                      <p className="mt-1 text-sm font-bold text-zinc-900 tabular-nums dark:text-white">
                        {s.value}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="mt-6">
                  <Link to={currentRole.ctaTo} className="btn-primary">
                    {currentRole.ctaLabel}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="space-y-3 rounded-2xl border border-zinc-200/80 bg-white/90 p-5 dark:border-zinc-800/80 dark:bg-zinc-950/80">
                  <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                    What you can do inside
                  </p>
                  {currentRole.items.map((item, idx) => (
                    <motion.div
                      key={item.title}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.06 }}
                      className="flex items-center justify-between gap-3 rounded-xl border border-zinc-200/70 bg-zinc-50/70 px-4 py-3 text-sm dark:border-zinc-800/70 dark:bg-zinc-900/60"
                    >
                      <span className="flex items-center gap-2.5 font-medium text-zinc-800 dark:text-zinc-100">
                        <CheckCircle2
                          className={`h-4 w-4 shrink-0 ${
                            item.done ? 'text-emerald-500' : 'text-indigo-500'
                          }`}
                        />
                        {item.title}
                      </span>
                      <span className="shrink-0 rounded-full bg-indigo-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
                        {item.status}
                      </span>
                    </motion.div>
                  ))}
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </section>

      {/* Friendly Benefits Grid */}
      <section
        id="benefits"
        className="relative z-10 border-t border-zinc-200/70 bg-white/40 py-20 dark:border-zinc-800/70 dark:bg-zinc-900/20"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {SIMPLE_BENEFITS.map((b, idx) => {
              const Icon = b.icon;
              return (
                <motion.div
                  key={b.title}
                  custom={idx}
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true, amount: 0.25 }}
                  variants={fadeUp}
                  whileHover={{ y: -4 }}
                  className="surface-card p-5 hover:border-indigo-500/35"
                >
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-500 dark:text-indigo-400">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-sm font-bold text-zinc-900 dark:text-white">
                    {b.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                    {b.description}
                  </p>
                </motion.div>
              );
            })}
          </div>

          {/* Bottom Inviting CTA */}
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.3 }}
            variants={fadeUp}
            className="mt-14 flex flex-col items-center justify-between gap-6 rounded-3xl border border-indigo-500/25 bg-gradient-to-r from-indigo-600/10 via-violet-600/10 to-emerald-500/10 p-8 text-center sm:flex-row sm:text-left"
          >
            <div>
              <h3 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-white">
                Ready to start your next project?
              </h3>
              <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                Create a free client account or sign in with your team credentials.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Link to="/login" className="btn-secondary px-5 py-3">
                Sign In
              </Link>
              <Link to={primaryCtaTo} className="btn-primary px-6 py-3 shadow-glow">
                {primaryCtaLabel}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t border-zinc-200/80 py-8 dark:border-zinc-800/80">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 text-xs text-zinc-500 dark:text-zinc-400 sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-indigo-500" />
            <span className="font-semibold text-zinc-800 dark:text-zinc-200">StackPulse</span>
            <span>&mdash; Simple Software House &amp; Client Hub</span>
          </div>
          <div className="flex items-center gap-5">
            <Link to="/login" className="hover:text-zinc-900 dark:hover:text-white">
              Sign In
            </Link>
            <Link to="/register" className="hover:text-zinc-900 dark:hover:text-white">
              Get Started Free
            </Link>
            <Link to="/forgot-password" className="hover:text-zinc-900 dark:hover:text-white">
              Reset Password
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
