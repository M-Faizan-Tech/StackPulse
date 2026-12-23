import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Copy,
  KeyRound,
  Mail,
  Moon,
  Sun
} from 'lucide-react';
import { toast } from 'sonner';
import { authApi, getErrorMessage } from '../services/api';
import { useTheme } from '../context/ThemeContext';

export function ForgotPasswordPage() {
  const { theme, toggleTheme } = useTheme();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [devReset, setDevReset] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim()) {
      toast.error('Please enter your account email address.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await authApi.forgotPassword({ email: email.trim() });
      toast.success(res.message || 'Password reset request sent.');
      setSubmitted(true);
      if (res.dev_reset_url && res.dev_reset_token) {
        setDevReset({
          url: res.dev_reset_url,
          token: res.dev_reset_token,
          expiresIn: res.expires_in_minutes || 15
        });
      } else {
        setDevReset(null);
      }
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyLink = async () => {
    if (!devReset?.url) return;
    try {
      await navigator.clipboard.writeText(devReset.url);
      toast.success('Reset link copied to clipboard.');
    } catch {
      toast.error('Could not copy automatically.');
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-between bg-zinc-50 px-4 py-8 dark:bg-zinc-950 sm:px-6 lg:px-8">
      <div className="mx-auto flex w-full max-w-4xl items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-glow">
            <Activity className="h-5 w-5" />
          </div>
          <span className="text-base font-bold tracking-tight text-zinc-900 dark:text-white">
            StackPulse
          </span>
        </Link>

        <button
          type="button"
          onClick={toggleTheme}
          aria-label="Toggle theme"
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
      </div>

      <div className="mx-auto w-full max-w-md py-10">
        <div className="surface-card p-6 sm:p-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-500">
              <KeyRound className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-zinc-900 dark:text-white">
                Forgot your password?
              </h1>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Available for Admin, Client, and Developer accounts.
              </p>
            </div>
          </div>

          {!submitted ? (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                Enter your registered email address and we&apos;ll generate a secure, single-use
                password reset link valid for 15 minutes.
              </p>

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

              <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
                {submitting ? 'Generating Reset Link...' : 'Send Reset Link'}
                {!submitting && <ArrowRight className="h-4 w-4" />}
              </button>
            </form>
          ) : (
            <div className="mt-6 space-y-4">
              <div className="flex items-start gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
                <div>
                  <p className="font-semibold">Reset request processed</p>
                  <p className="mt-1 text-xs opacity-90">
                    If an active account exists for <strong>{email}</strong>, a password reset link
                    has been generated and logged to the backend console.
                  </p>
                </div>
              </div>

              {devReset && (
                <div className="space-y-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                      Dev / Demo Mode (No SMTP Configured)
                    </span>
                    <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                      Expires in {devReset.expiresIn}m
                    </span>
                  </div>
                  <p className="break-all rounded-lg border border-zinc-200 bg-white p-2.5 font-mono text-[11px] text-zinc-800 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200">
                    {devReset.url}
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={handleCopyLink}
                      className="btn-secondary flex-1 py-2 text-xs"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      Copy Link
                    </button>
                    <Link
                      to={`/reset-password?token=${encodeURIComponent(devReset.token)}`}
                      className="btn-primary flex-1 py-2 text-xs"
                    >
                      Open Reset Page
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  setSubmitted(false);
                  setDevReset(null);
                }}
                className="btn-secondary w-full"
              >
                Try another email
              </button>
            </div>
          )}

          <div className="mt-6 border-t border-zinc-200/80 pt-5 text-center dark:border-zinc-800/80">
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Sign In
            </Link>
          </div>
        </div>
      </div>

      <div />
    </div>
  );
}
