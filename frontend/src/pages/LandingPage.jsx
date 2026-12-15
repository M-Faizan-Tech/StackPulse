import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  BarChart3,
  Briefcase,
  CheckCircle2,
  ClipboardList,
  Flag,
  Layers,
  MessageSquareHeart,
  Moon,
  Receipt,
  ShieldCheck,
  Sparkles,
  Sun,
  Users,
  UsersRound
} from 'lucide-react';
import { systemApi } from '../services/api';
import { useTheme } from '../context/ThemeContext';
import { getHomeRouteForRole, useAuth } from '../context/AuthContext';

const PREVIEW_TABS = [
  {
    id: 'kpis',
    label: 'Executive KPIs',
    metrics: [
      { label: 'Active Clients', value: '100', sub: 'Enterprise, SMB & Startups' },
      { label: 'Contract Pipeline', value: '$1.84M', sub: 'Agreed & tracked deals' },
      { label: 'On-Time Milestones', value: '94.2%', sub: 'Ready for Demo & Completed' }
    ],
    rows: [
      { name: 'NovaTech Cloud Migration', tag: 'In-House', status: 'In Progress', meta: '$145,000' },
      { name: 'Vertex Labs AI Copilot', tag: 'In-House', status: 'Ready for Demo', meta: '$92,500' },
      { name: 'Orbit Systems Mobile App', tag: 'Outsource', status: 'Completed', meta: '$68,000' }
    ]
  },
  {
    id: 'milestones',
    label: 'Milestones',
    metrics: [
      { label: 'Total Deliverables', value: '48', sub: 'Across active client deals' },
      { label: 'Ready for Demo', value: '9', sub: 'Awaiting client sign-off' },
      { label: 'Weighted Release', value: '35%', sub: 'Next invoice milestone' }
    ],
    rows: [
      { name: 'Phase 1 — Core API & Auth', tag: '25% Weight', status: 'Completed', meta: 'Signed off' },
      { name: 'Phase 2 — Analytics Engine', tag: '40% Weight', status: 'Ready for Demo', meta: 'Due Dec 20' },
      { name: 'Phase 3 — Production Cutover', tag: '35% Weight', status: 'In Progress', meta: 'Due Jan 12' }
    ]
  },
  {
    id: 'invoices',
    label: 'Invoices',
    metrics: [
      { label: 'Collected Revenue', value: '$612,400', sub: 'Bank, Card & Online' },
      { label: 'Pending Balance', value: '$84,200', sub: 'Unpaid & partial settlements' },
      { label: 'Avg Settlement', value: '4.2 days', sub: 'From milestone approval' }
    ],
    rows: [
      { name: 'INV-1042 • BrightPath', tag: 'Bank Transfer', status: 'Paid', meta: '$38,500' },
      { name: 'INV-1043 • BluePeak', tag: 'Credit Card', status: 'Unpaid', meta: '$24,000' },
      { name: 'INV-1044 • Zenith Works', tag: 'Online', status: 'Paid', meta: '$51,200' }
    ]
  }
];

const BENTO_FEATURES = [
  {
    title: 'Client Onboarding',
    description:
      'Manage Startup, SMB, Enterprise, and Individual accounts from Lead capture to Active delivery with self-service portal registration.',
    icon: Users,
    span: 'lg:col-span-2',
    accent: 'from-indigo-500/15 to-violet-500/5 text-indigo-500 dark:text-indigo-400',
    badge: 'CRM & Portal'
  },
  {
    title: 'Requirement Intake',
    description:
      'Capture technical scopes, document links, In-House vs. Outsource routing, and cost/day estimates with one-click Admin approval.',
    icon: ClipboardList,
    span: 'lg:col-span-1',
    accent: 'from-sky-500/15 to-cyan-500/5 text-sky-500 dark:text-sky-400',
    badge: 'Scoping'
  },
  {
    title: 'Project Milestones',
    description:
      'Track weighted delivery phases across Not Started, In Progress, Ready for Demo, and Completed states linked directly to deals.',
    icon: Flag,
    span: 'lg:col-span-1',
    accent: 'from-violet-500/15 to-fuchsia-500/5 text-violet-500 dark:text-violet-400',
    badge: 'Delivery'
  },
  {
    title: 'Financial Deals & Invoicing',
    description:
      'Convert approved requirements into contractual deals, generate milestone-backed invoices with tax, and reconcile partial payments.',
    icon: Receipt,
    span: 'lg:col-span-2',
    accent: 'from-emerald-500/15 to-teal-500/5 text-emerald-500 dark:text-emerald-400',
    badge: 'Revenue Ledger'
  },
  {
    title: 'Staff & Vendor Allocation',
    description:
      'Coordinate in-house developers, skill matrices, attendance, payroll, and external vendor agencies across project tasks.',
    icon: UsersRound,
    span: 'lg:col-span-2',
    accent: 'from-amber-500/15 to-orange-500/5 text-amber-500 dark:text-amber-400',
    badge: 'Workforce Ops'
  },
  {
    title: 'Feedback & Audit Tracking',
    description:
      'Collect 5-star deal reviews, monitor support ticket counts, and enforce accountability with immutable system audit logs.',
    icon: MessageSquareHeart,
    span: 'lg:col-span-1',
    accent: 'from-rose-500/15 to-pink-500/5 text-rose-500 dark:text-rose-400',
    badge: 'CSAT & Governance'
  }
];

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Intake & Scoping',
    description:
      'Clients register and submit structured requirements with cost estimates, delivery days, and In-House or Outsource preferences.',
    icon: ClipboardList
  },
  {
    step: '02',
    title: 'Deal & Team Execution',
    description:
      'Admins approve scopes, formalize financial deals, break down weighted milestones, and assign developers or vendor agencies.',
    icon: Briefcase
  },
  {
    step: '03',
    title: 'Billing & Feedback Loop',
    description:
      'Invoices tie directly to milestones with real-time payment reconciliation, followed by verified client ratings and audit trails.',
    icon: BarChart3
  }
];

export function LandingPage() {
  const { theme, toggleTheme } = useTheme();
  const { isAuthenticated, user } = useAuth();
  const [activeTab, setActiveTab] = useState('kpis');
  const [apiHealth, setApiHealth] = useState({ checked: false, online: false, clients: null });

  useEffect(() => {
    let mounted = true;
    Promise.allSettled([systemApi.getStatus(), systemApi.getDbTest()]).then(([statusRes, dbRes]) => {
      if (!mounted) return;
      const online = statusRes.status === 'fulfilled' && statusRes.value?.success;
      const clients =
        dbRes.status === 'fulfilled' && dbRes.value?.success ? dbRes.value.totalClients : null;
      setApiHealth({ checked: true, online: Boolean(online), clients });
    });
    return () => {
      mounted = false;
    };
  }, []);

  const currentTab = PREVIEW_TABS.find((t) => t.id === activeTab) || PREVIEW_TABS[0];
  const dashboardTarget = isAuthenticated ? getHomeRouteForRole(user?.role) : '/dashboard';

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100">
      {/* Ambient Background Glow */}
      <div className="pointer-events-none fixed inset-x-0 top-0 -z-0 h-[520px] overflow-hidden">
        <div className="mx-auto h-full max-w-6xl bg-[radial-gradient(ellipse_at_top,rgba(99,102,241,0.18),transparent_65%)] dark:bg-[radial-gradient(ellipse_at_top,rgba(99,102,241,0.22),transparent_65%)]" />
      </div>

      {/* Navbar */}
      <header className="sticky top-0 z-40 border-b border-zinc-200/70 bg-white/75 backdrop-blur-xl dark:border-zinc-800/70 dark:bg-zinc-950/75">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-glow">
              <Activity className="h-5 w-5" />
            </div>
            <span className="text-base font-bold tracking-tight">StackPulse</span>
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-medium text-zinc-600 dark:text-zinc-400 md:flex">
            <a href="#features" className="transition-colors hover:text-zinc-900 dark:hover:text-white">
              Platform
            </a>
            <a href="#workflow" className="transition-colors hover:text-zinc-900 dark:hover:text-white">
              Workflow
            </a>
            <Link to="/register" className="transition-colors hover:text-zinc-900 dark:hover:text-white">
              Client Onboarding
            </Link>
          </nav>

          <div className="flex items-center gap-2.5">
            <div className="hidden items-center gap-1.5 rounded-full border border-zinc-200 bg-white/80 px-3 py-1 text-xs font-medium dark:border-zinc-800 dark:bg-zinc-900/80 sm:flex">
              <span
                className={`h-2 w-2 rounded-full ${
                  !apiHealth.checked
                    ? 'bg-zinc-400 animate-pulse'
                    : apiHealth.online
                    ? 'bg-emerald-500'
                    : 'bg-amber-500'
                }`}
              />
              <span className="text-zinc-600 dark:text-zinc-300">
                {!apiHealth.checked
                  ? 'Checking API...'
                  : apiHealth.online
                  ? apiHealth.clients != null
                    ? `Live • ${apiHealth.clients} Clients`
                    : 'API Online'
                  : 'Preview Mode'}
              </span>
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <Link to="/login" className="btn-secondary hidden sm:inline-flex">
              Client Portal / Login
            </Link>
            <Link to={dashboardTarget} className="btn-primary">
              Launch Dashboard
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative z-10 mx-auto max-w-7xl px-4 pb-20 pt-14 sm:px-6 sm:pt-20 lg:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/25 bg-indigo-500/10 px-3.5 py-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
              <Sparkles className="h-3.5 w-3.5" />
              17-Table Software House Operating System
            </div>

            <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-zinc-900 dark:text-white sm:text-5xl lg:text-[3.25rem] lg:leading-[1.1]">
              StackPulse — Intelligent Software House &amp; Client Operations Hub
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-zinc-600 dark:text-zinc-400 sm:text-lg">
              Unify client onboarding, requirement scoping, financial deals, milestone delivery,
              invoicing, and developer allocation inside one sleek, role-aware command center.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link to={dashboardTarget} className="btn-primary px-6 py-3 text-sm shadow-glow">
                Launch Dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/login" className="btn-secondary px-6 py-3 text-sm">
                Client Portal / Login
              </Link>
            </div>

            <div className="mt-10 grid grid-cols-3 gap-4 border-t border-zinc-200/80 pt-6 dark:border-zinc-800/80">
              <div>
                <p className="text-xl font-bold text-zinc-900 tabular-nums dark:text-white">3 Roles</p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">Admin, Client &amp; Dev</p>
              </div>
              <div>
                <p className="text-xl font-bold text-zinc-900 tabular-nums dark:text-white">4,000+</p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">Seeded operational rows</p>
              </div>
              <div>
                <p className="text-xl font-bold text-zinc-900 tabular-nums dark:text-white">Real-Time</p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">Payment &amp; audit sync</p>
              </div>
            </div>
          </div>

          {/* Interactive Live Dashboard Preview Card */}
          <div className="lg:col-span-6">
            <div className="glass-card overflow-hidden p-1.5 shadow-glow">
              <div className="rounded-xl border border-zinc-200/70 bg-white p-5 dark:border-zinc-800/80 dark:bg-zinc-950/90">
                {/* Preview Window Top */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200/80 pb-4 dark:border-zinc-800/80">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-rose-500/80" />
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-500/80" />
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-500/80" />
                    <span className="ml-2 text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                      stackpulse.app / console
                    </span>
                  </div>

                  <div className="flex rounded-lg bg-zinc-100 p-0.5 dark:bg-zinc-900">
                    {PREVIEW_TABS.map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveTab(tab.id)}
                        className={`rounded-md px-2.5 py-1 text-xs font-medium transition-all ${
                          activeTab === tab.id
                            ? 'bg-white text-zinc-900 shadow-sm dark:bg-zinc-800 dark:text-white'
                            : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Preview KPI Strip */}
                <div className="mt-4 grid grid-cols-3 gap-3">
                  {currentTab.metrics.map((m) => (
                    <div
                      key={m.label}
                      className="rounded-xl border border-zinc-200/70 bg-zinc-50/70 p-3 dark:border-zinc-800/80 dark:bg-zinc-900/60"
                    >
                      <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                        {m.label}
                      </p>
                      <p className="mt-1 text-lg font-bold tracking-tight tabular-nums text-zinc-900 dark:text-white">
                        {m.value}
                      </p>
                      <p className="mt-0.5 truncate text-[10px] text-zinc-400">{m.sub}</p>
                    </div>
                  ))}
                </div>

                {/* Preview Rows */}
                <div className="mt-4 divide-y divide-zinc-200/70 rounded-xl border border-zinc-200/70 dark:divide-zinc-800/70 dark:border-zinc-800/80">
                  {currentTab.rows.map((row) => (
                    <div
                      key={row.name}
                      className="flex items-center justify-between gap-3 px-3.5 py-3 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-zinc-800 dark:text-zinc-100">
                          {row.name}
                        </p>
                        <p className="text-[11px] text-zinc-500 dark:text-zinc-400">{row.tag}</p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2.5">
                        <span className="rounded-full bg-indigo-500/10 px-2.5 py-0.5 text-[11px] font-medium text-indigo-600 dark:text-indigo-400">
                          {row.status}
                        </span>
                        <span className="font-semibold tabular-nums text-zinc-700 dark:text-zinc-200">
                          {row.meta}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-4 flex items-center justify-between rounded-xl bg-gradient-to-r from-indigo-500/10 via-violet-500/10 to-emerald-500/10 px-4 py-2.5 text-xs">
                  <span className="flex items-center gap-2 font-medium text-zinc-700 dark:text-zinc-200">
                    <ShieldCheck className="h-4 w-4 text-indigo-500" />
                    JWT Role-Isolated Portals Active
                  </span>
                  <Link
                    to="/login"
                    className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                  >
                    Try Live &rarr;
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Bento Key Features Grid */}
      <section
        id="features"
        className="relative z-10 mx-auto max-w-7xl border-t border-zinc-200/70 px-4 py-20 dark:border-zinc-800/70 sm:px-6 lg:px-8"
      >
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-indigo-500">
            End-to-End Architecture
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-zinc-900 dark:text-white">
            Every software house workflow, cleanly connected.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
            Built directly on top of your relational MySQL schema and Express APIs—eliminating
            disconnected spreadsheets across sales, delivery, finance, and HR.
          </p>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {BENTO_FEATURES.map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.title}
                className={`surface-card group relative overflow-hidden p-6 hover:-translate-y-0.5 hover:border-indigo-500/40 ${feat.span}`}
              >
                <div
                  className={`inline-flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${feat.accent}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <span className="ml-3 rounded-full border border-zinc-200 px-2.5 py-0.5 text-[11px] font-medium text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
                  {feat.badge}
                </span>
                <h3 className="mt-4 text-lg font-bold tracking-tight text-zinc-900 dark:text-white">
                  {feat.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                  {feat.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3-Step Workflow Strip */}
      <section
        id="workflow"
        className="relative z-10 border-t border-zinc-200/70 bg-white/50 py-20 dark:border-zinc-800/70 dark:bg-zinc-900/30"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-indigo-500">
                How It Works
              </p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-zinc-900 dark:text-white">
                From requirement brief to settled invoice in 3 steps
              </h2>
            </div>
            <Link to="/register" className="btn-secondary">
              Onboard New Client
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {WORKFLOW_STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.step} className="surface-card relative p-6">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold tracking-widest text-indigo-500">
                      STEP {item.step}
                    </span>
                    <Icon className="h-5 w-5 text-zinc-400" />
                  </div>
                  <h3 className="mt-4 text-lg font-bold text-zinc-900 dark:text-white">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-zinc-200/80 py-10 dark:border-zinc-800/80">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 text-xs text-zinc-500 dark:text-zinc-400 sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <Layers className="h-4 w-4 text-indigo-500" />
            <span className="font-semibold text-zinc-800 dark:text-zinc-200">StackPulse</span>
            <span>&mdash; Intelligent Software House &amp; Client Operations Hub</span>
          </div>
          <div className="flex items-center gap-5">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
              MySQL + Express + React
            </span>
            <Link to="/login" className="hover:text-zinc-900 dark:hover:text-white">
              Sign In
            </Link>
            <Link to="/register" className="hover:text-zinc-900 dark:hover:text-white">
              Register Client
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
