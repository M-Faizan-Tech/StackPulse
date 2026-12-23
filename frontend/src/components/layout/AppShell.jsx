import React, { useEffect, useMemo, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  Briefcase,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  FileSpreadsheet,
  Flag,
  Home,
  LayoutDashboard,
  LogOut,
  MessageSquareHeart,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Receipt,
  Search,
  ShieldCheck,
  Sun,
  Users,
  UsersRound
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import {
  AnimatedBreadcrumbs,
  CascadeDropdown,
  CommandPalette,
  MorphingHamburger
} from '../ui/MotionPrimitives';

const ADMIN_NAV = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/dashboard/clients', label: 'Clients', icon: Users },
  { to: '/dashboard/requirements', label: 'Requirements', icon: ClipboardList },
  { to: '/dashboard/deals', label: 'Financial Deals', icon: Briefcase },
  { to: '/dashboard/milestones', label: 'Milestones', icon: Flag },
  { to: '/dashboard/invoices', label: 'Invoices & Payments', icon: Receipt },
  { to: '/dashboard/staff', label: 'Staff & Delivery', icon: UsersRound },
  { to: '/dashboard/feedback', label: 'Client Feedback', icon: MessageSquareHeart },
  { to: '/dashboard/system', label: 'Accounts & Audit', icon: ShieldCheck }
];

const CLIENT_NAV = [
  { to: '/portal', label: 'Portal Overview', icon: LayoutDashboard, end: true },
  { to: '/portal/requirements', label: 'My Requirements', icon: ClipboardList },
  { to: '/portal/projects', label: 'Deals & Milestones', icon: Flag },
  { to: '/portal/invoices', label: 'Invoices & Payments', icon: Receipt },
  { to: '/portal/feedback', label: 'Feedback', icon: MessageSquareHeart }
];

const DEVELOPER_NAV = [
  { to: '/developer', label: 'Workspace', icon: LayoutDashboard, end: true },
  { to: '/developer/tasks', label: 'My Tasks', icon: CheckSquare },
  { to: '/developer/attendance', label: 'Attendance & Skills', icon: FileSpreadsheet }
];

export function AppShell({ title, subtitle, children }) {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem('stackpulse_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });
  const [paletteOpen, setPaletteOpen] = useState(false);

  const navItems =
    user?.role === 'Client'
      ? CLIENT_NAV
      : user?.role === 'Developer'
      ? DEVELOPER_NAV
      : ADMIN_NAV;

  useEffect(() => {
    try {
      localStorage.setItem('stackpulse_sidebar_collapsed', String(collapsed));
    } catch {
      // ignore storage errors
    }
  }, [collapsed]);

  // Global Ctrl+K / Cmd+K shortcut (#10 Command Palette)
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const roleAccent =
    user?.role === 'Client'
      ? 'bg-emerald-500/10 text-emerald-500 ring-emerald-500/20'
      : user?.role === 'Developer'
      ? 'bg-sky-500/10 text-sky-500 ring-sky-500/20'
      : 'bg-indigo-500/10 text-indigo-500 ring-indigo-500/20';

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // Dynamic breadcrumbs (#6)
  const breadcrumbs = useMemo(() => {
    const base =
      user?.role === 'Client'
        ? { label: 'Client Portal', to: '/portal' }
        : user?.role === 'Developer'
        ? { label: 'Developer', to: '/developer' }
        : { label: 'Dashboard', to: '/dashboard' };

    const items = [base];
    if (location.pathname !== base.to) {
      const matched = navItems.find((n) => !n.end && location.pathname.startsWith(n.to));
      items.push({ label: matched ? matched.label : title });
    }
    return items;
  }, [location.pathname, navItems, title, user?.role]);

  // Command palette items (#10)
  const commandItems = useMemo(() => {
    return [
      ...navItems.map((item) => ({
        label: item.label,
        to: item.to,
        icon: item.icon,
        group: user?.role || 'Navigate'
      })),
      {
        label: 'Public Landing Page',
        to: '/',
        icon: Home,
        group: 'General'
      },
      {
        label: theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode',
        icon: theme === 'dark' ? Sun : Moon,
        group: 'Preferences',
        onSelect: toggleTheme
      },
      {
        label: 'Sign Out',
        icon: LogOut,
        group: 'Account',
        onSelect: handleLogout
      }
    ];
  }, [navItems, theme, user?.role]);

  const headerMenuItems = [
    {
      label: 'Quick Navigation',
      hint: 'Ctrl+K',
      icon: Search,
      onClick: () => setPaletteOpen(true)
    },
    {
      label: 'Public Site',
      icon: Home,
      onClick: () => navigate('/')
    },
    {
      label: theme === 'dark' ? 'Light Mode' : 'Dark Mode',
      icon: theme === 'dark' ? Sun : Moon,
      onClick: toggleTheme
    },
    {
      label: 'Sign Out',
      icon: LogOut,
      danger: true,
      onClick: handleLogout
    }
  ];

  const renderSidebarContent = (isMobile = false) => {
    const isCollapsed = !isMobile && collapsed;
    return (
      <div className="flex h-full flex-col">
        <div
          className={`flex items-center ${
            isCollapsed ? 'justify-center px-3' : 'justify-between px-4'
          } py-5`}
        >
          <Link to="/" className="flex items-center gap-2.5 overflow-hidden">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-glow">
              <Activity className="h-5 w-5" />
            </div>
            <AnimatePresence initial={false}>
              {!isCollapsed && (
                <motion.div
                  initial={{ opacity: 0, width: 0 }}
                  animate={{ opacity: 1, width: 'auto' }}
                  exit={{ opacity: 0, width: 0 }}
                  transition={{ duration: 0.18 }}
                  className="overflow-hidden whitespace-nowrap"
                >
                  <span className="text-base font-bold tracking-tight text-zinc-900 dark:text-white">
                    StackPulse
                  </span>
                  <span className="block text-[10px] font-medium uppercase tracking-widest text-zinc-400">
                    Operations Hub
                  </span>
                </motion.div>
              )}
            </AnimatePresence>
          </Link>

          {!isMobile && !isCollapsed && (
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              title="Collapse sidebar"
              className="rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          )}
        </div>

        {!isMobile && isCollapsed && (
          <div className="mb-2 flex justify-center">
            <button
              type="button"
              onClick={() => setCollapsed(false)}
              title="Expand sidebar"
              className="rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          </div>
        )}

        <AnimatePresence initial={false}>
          {!isCollapsed && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.18 }}
              className="overflow-hidden px-4 pb-3"
            >
              <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/80 px-3 py-2.5 dark:border-zinc-800/80 dark:bg-zinc-900/60">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                    {user?.email}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ring-1 ring-inset ${roleAccent}`}
                  >
                    {user?.role}
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                  Account #{user?.account_id}
                  {user?.client_id ? ` • Client #${user.client_id}` : ''}
                  {user?.developer_id ? ` • Dev #${user.developer_id}` : ''}
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                title={isCollapsed ? item.label : undefined}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `group flex items-center ${
                    isCollapsed ? 'justify-center px-2.5' : 'justify-between px-3'
                  } rounded-xl py-2.5 text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-indigo-600/10 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400'
                      : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800/60 dark:hover:text-zinc-100'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span className="flex items-center gap-3 overflow-hidden">
                      <Icon
                        className={`h-4 w-4 shrink-0 transition-transform duration-150 group-hover:scale-110 ${
                          isActive ? 'text-indigo-500 dark:text-indigo-400' : ''
                        }`}
                      />
                      {!isCollapsed && (
                        <span className="truncate whitespace-nowrap">{item.label}</span>
                      )}
                    </span>
                    {!isCollapsed && isActive && <ChevronRight className="h-3.5 w-3.5 opacity-70" />}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-zinc-200/80 p-3 dark:border-zinc-800/80">
          <button
            type="button"
            onClick={handleLogout}
            title={isCollapsed ? 'Sign out' : undefined}
            className={`flex w-full items-center ${
              isCollapsed ? 'justify-center px-2.5' : 'gap-3 px-3'
            } rounded-xl py-2.5 text-sm font-medium text-rose-600 transition-colors hover:bg-rose-500/10 dark:text-rose-400`}
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!isCollapsed && <span className="whitespace-nowrap">Sign out</span>}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="flex min-h-screen bg-zinc-50 dark:bg-zinc-950">
      {/* Desktop Collapsible Sidebar (#3) */}
      <motion.aside
        animate={{ width: collapsed ? 76 : 256 }}
        transition={{ type: 'spring', stiffness: 360, damping: 34 }}
        className="hidden shrink-0 border-r border-zinc-200/80 bg-white/80 backdrop-blur-xl dark:border-zinc-800/80 dark:bg-zinc-950/90 lg:block"
      >
        <div className="sticky top-0 h-screen overflow-hidden">{renderSidebarContent(false)}</div>
      </motion.aside>

      {/* Mobile Drawer Sidebar */}
      <AnimatePresence>
        {sidebarOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="fixed inset-0 bg-zinc-950/60 backdrop-blur-sm"
              onClick={() => setSidebarOpen(false)}
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 380, damping: 34 }}
              className="relative z-10 w-72 border-r border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950"
            >
              {renderSidebarContent(true)}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-zinc-200/80 bg-white/75 backdrop-blur-xl dark:border-zinc-800/80 dark:bg-zinc-950/75">
          <div className="flex h-16 items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              {/* Morphing Hamburger -> X (#1) */}
              <MorphingHamburger
                open={sidebarOpen}
                onClick={() => setSidebarOpen((v) => !v)}
                className="lg:hidden"
              />
              <div className="min-w-0">
                <AnimatedBreadcrumbs items={breadcrumbs} />
                <h1 className="truncate text-base font-bold tracking-tight text-zinc-900 dark:text-white sm:text-lg">
                  {title}
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {/* Ctrl+K Command Palette Trigger (#10) */}
              <button
                type="button"
                onClick={() => setPaletteOpen(true)}
                className="hidden items-center gap-2.5 rounded-xl border border-zinc-200 bg-zinc-50/80 px-3 py-2 text-xs text-zinc-500 transition-colors hover:border-zinc-300 hover:bg-white hover:text-zinc-800 dark:border-zinc-800 dark:bg-zinc-900/70 dark:text-zinc-400 dark:hover:border-zinc-700 dark:hover:text-zinc-100 sm:inline-flex"
              >
                <Search className="h-3.5 w-3.5" />
                <span>Jump to...</span>
                <kbd className="rounded bg-zinc-200/80 px-1.5 py-0.5 font-mono text-[10px] text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                  Ctrl+K
                </kbd>
              </button>

              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Toggle theme"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-200 bg-white text-zinc-600 transition-colors hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
              >
                {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>

              {/* Cascade Dropdown (#5) */}
              <CascadeDropdown
                items={headerMenuItems}
                trigger={
                  <button
                    type="button"
                    className="inline-flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
                  >
                    <span
                      className={`flex h-6 w-6 items-center justify-center rounded-lg text-[10px] font-bold uppercase ring-1 ring-inset ${roleAccent}`}
                    >
                      {(user?.role || 'U')[0]}
                    </span>
                    <span className="hidden max-w-[110px] truncate md:inline">{user?.role}</span>
                    <ChevronDown className="h-3.5 w-3.5 opacity-60" />
                  </button>
                }
              />
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">
            {subtitle && (
              <p className="mb-4 text-xs text-zinc-500 dark:text-zinc-400">{subtitle}</p>
            )}
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            >
              {children}
            </motion.div>
          </div>
        </main>
      </div>

      {/* Global Command Palette (#10) */}
      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        items={commandItems}
      />
    </div>
  );
}
