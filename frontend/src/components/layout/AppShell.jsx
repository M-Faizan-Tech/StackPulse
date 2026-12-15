import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Activity,
  Briefcase,
  CheckSquare,
  ChevronRight,
  ClipboardList,
  FileSpreadsheet,
  Flag,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareHeart,
  Moon,
  Receipt,
  ShieldCheck,
  Sun,
  Users,
  UsersRound,
  X
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';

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
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navItems =
    user?.role === 'Client'
      ? CLIENT_NAV
      : user?.role === 'Developer'
      ? DEVELOPER_NAV
      : ADMIN_NAV;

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

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-5 py-5">
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-glow">
            <Activity className="h-5 w-5" />
          </div>
          <div>
            <span className="text-base font-bold tracking-tight text-zinc-900 dark:text-white">
              StackPulse
            </span>
            <span className="block text-[10px] font-medium uppercase tracking-widest text-zinc-400">
              Operations Hub
            </span>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="px-4 pb-3">
        <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/80 px-3 py-2.5 dark:border-zinc-800/80 dark:bg-zinc-900/60">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-xs font-semibold text-zinc-800 dark:text-zinc-200">
              {user?.email}
            </span>
            <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ring-1 ring-inset ${roleAccent}`}>
              {user?.role}
            </span>
          </div>
          <p className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
            Account #{user?.account_id}
            {user?.client_id ? ` • Client #${user.client_id}` : ''}
            {user?.developer_id ? ` • Dev #${user.developer_id}` : ''}
          </p>
        </div>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `group flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-indigo-600/10 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400'
                    : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800/60 dark:hover:text-zinc-100'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span className="flex items-center gap-3">
                    <Icon className={`h-4 w-4 ${isActive ? 'text-indigo-500 dark:text-indigo-400' : ''}`} />
                    {item.label}
                  </span>
                  {isActive && <ChevronRight className="h-3.5 w-3.5 opacity-70" />}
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
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-rose-600 transition-colors hover:bg-rose-500/10 dark:text-rose-400"
        >
          <LogOut className="h-4 w-4" />
          Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-zinc-50 dark:bg-zinc-950">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-zinc-200/80 bg-white/80 backdrop-blur-xl dark:border-zinc-800/80 dark:bg-zinc-950/90 lg:block">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer Sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-zinc-950/60 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 w-72 border-r border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-zinc-200/80 bg-white/75 backdrop-blur-xl dark:border-zinc-800/80 dark:bg-zinc-950/75">
          <div className="flex h-16 items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="rounded-xl border border-zinc-200 p-2 text-zinc-600 hover:bg-zinc-100 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-800 lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <h1 className="truncate text-base font-bold tracking-tight text-zinc-900 dark:text-white sm:text-lg">
                  {title}
                </h1>
                {subtitle && (
                  <p className="hidden truncate text-xs text-zinc-500 dark:text-zinc-400 sm:block">
                    {subtitle}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <Link to="/" className="btn-ghost hidden text-xs sm:inline-flex">
                Public Site
              </Link>
              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Toggle theme"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-200 bg-white text-zinc-600 transition-colors hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
              >
                {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl animate-fade-in">{children}</div>
        </main>
      </div>
    </div>
  );
}
