import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Activity, ArrowRight, Eye, EyeOff, Lock, Mail, Moon, Shield, Sun } from 'lucide-react';
import { toast } from 'sonner';
import { getHomeRouteForRole, useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { getErrorMessage } from '../services/api';

export function LoginPage() {
  const { login } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      toast.error('Please enter your email and password.');
      return;
    }

    setSubmitting(true);
    try {
      const account = await login({ email: email.trim(), password });
      toast.success(`Signed in as ${account.role} (${account.email})`);
      navigate(getHomeRouteForRole(account.role), { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-zinc-50 dark:bg-zinc-950">
      {/* Left Brand Panel */}
      <div className="relative hidden w-1/2 flex-col justify-between overflow-hidden border-r border-zinc-200/80 bg-zinc-900 p-12 text-white dark:border-zinc-800/80 lg:flex">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(99,102,241,0.35),transparent_55%)]" />
        <div className="relative z-10 flex items-center gap-3">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 shadow-glow">
              <Activity className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold tracking-tight">StackPulse</span>
          </Link>
        </div>

        <div className="relative z-10 max-w-md space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-indigo-300">
            <Shield className="h-3.5 w-3.5" />
            Unified Role-Based Authentication
          </div>
          <h2 className="text-3xl font-bold leading-tight tracking-tight">
            One login for Admins, Clients, and Engineering Teams.
          </h2>
          <p className="text-sm leading-relaxed text-zinc-400">
            StackPulse automatically routes you to the Executive Operations Dashboard, the Client
            Portal, or the Developer Delivery Workspace based on your account role.
          </p>

          <div className="grid gap-3 pt-2 text-xs text-zinc-300">
            <div className="rounded-xl border border-white/10 bg-white/5 p-3.5">
              <strong className="text-white">Admin Console:</strong> Full oversight over clients,
              approvals, deals, milestones, invoices, staff, payroll &amp; audit logs.
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 p-3.5">
              <strong className="text-white">Client Portal:</strong> Submit requirements, monitor
              milestone progress, inspect invoice payments, and leave reviews.
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 p-3.5">
              <strong className="text-white">Developer Workspace:</strong> Manage assigned sprints,
              update task progress, and log daily attendance.
            </div>
          </div>
        </div>

        <p className="relative z-10 text-xs text-zinc-500">
          Connected to StackPulse API ({import.meta.env.VITE_API_URL || 'http://localhost:5000'})
        </p>
      </div>

      {/* Right Form Panel */}
      <div className="flex flex-1 flex-col justify-between p-6 sm:p-10">
        <div className="flex items-center justify-between">
          <Link to="/" className="text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-white">
            &larr; Back to home
          </Link>
          <button
            type="button"
            onClick={toggleTheme}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-200 bg-white text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>

        <div className="mx-auto w-full max-w-md">
          <div className="mb-8">
            <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-white">
              Sign in to StackPulse
            </h1>
            <p className="mt-1.5 text-sm text-zinc-500 dark:text-zinc-400">
              Enter your account credentials to access your workspace.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Email Address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="input-field pl-10"
                />
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="input-field pl-10 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
              {submitting ? 'Authenticating...' : 'Sign In'}
              {!submitting && <ArrowRight className="h-4 w-4" />}
            </button>
          </form>

          <div className="mt-6 rounded-xl border border-zinc-200/80 bg-white/70 p-4 text-center text-xs text-zinc-500 dark:border-zinc-800/80 dark:bg-zinc-900/50 dark:text-zinc-400">
            New client looking to start a project?{' '}
            <Link to="/register" className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400">
              Create a Client Portal Account
            </Link>
          </div>
        </div>

        <div />
      </div>
    </div>
  );
}
