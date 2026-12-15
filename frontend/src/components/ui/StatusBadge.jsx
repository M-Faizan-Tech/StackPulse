import React from 'react';

const STATUS_STYLES = {
  // General positive
  Active: 'bg-emerald-500/10 text-emerald-600 ring-emerald-500/20 dark:text-emerald-400',
  Approved: 'bg-emerald-500/10 text-emerald-600 ring-emerald-500/20 dark:text-emerald-400',
  Paid: 'bg-emerald-500/10 text-emerald-600 ring-emerald-500/20 dark:text-emerald-400',
  Completed: 'bg-emerald-500/10 text-emerald-600 ring-emerald-500/20 dark:text-emerald-400',
  Processed: 'bg-emerald-500/10 text-emerald-600 ring-emerald-500/20 dark:text-emerald-400',
  Present: 'bg-emerald-500/10 text-emerald-600 ring-emerald-500/20 dark:text-emerald-400',
  Free: 'bg-emerald-500/10 text-emerald-600 ring-emerald-500/20 dark:text-emerald-400',
  Expert: 'bg-emerald-500/10 text-emerald-600 ring-emerald-500/20 dark:text-emerald-400',

  // In-progress / informational
  'In Progress': 'bg-indigo-500/10 text-indigo-600 ring-indigo-500/20 dark:text-indigo-400',
  'Ready for Demo': 'bg-violet-500/10 text-violet-600 ring-violet-500/20 dark:text-violet-400',
  Lead: 'bg-sky-500/10 text-sky-600 ring-sky-500/20 dark:text-sky-400',
  'In-House': 'bg-indigo-500/10 text-indigo-600 ring-indigo-500/20 dark:text-indigo-400',
  Outsource: 'bg-cyan-500/10 text-cyan-600 ring-cyan-500/20 dark:text-cyan-400',
  Intermediate: 'bg-sky-500/10 text-sky-600 ring-sky-500/20 dark:text-sky-400',
  Medium: 'bg-sky-500/10 text-sky-600 ring-sky-500/20 dark:text-sky-400',
  Reassigned: 'bg-sky-500/10 text-sky-600 ring-sky-500/20 dark:text-sky-400',

  // Warning / Pending
  Pending: 'bg-amber-500/10 text-amber-600 ring-amber-500/20 dark:text-amber-400',
  Unpaid: 'bg-amber-500/10 text-amber-600 ring-amber-500/20 dark:text-amber-400',
  Busy: 'bg-amber-500/10 text-amber-600 ring-amber-500/20 dark:text-amber-400',
  'Half Day': 'bg-amber-500/10 text-amber-600 ring-amber-500/20 dark:text-amber-400',
  Leave: 'bg-amber-500/10 text-amber-600 ring-amber-500/20 dark:text-amber-400',
  'On Leave': 'bg-amber-500/10 text-amber-600 ring-amber-500/20 dark:text-amber-400',
  'On Hold': 'bg-amber-500/10 text-amber-600 ring-amber-500/20 dark:text-amber-400',
  High: 'bg-orange-500/10 text-orange-600 ring-orange-500/20 dark:text-orange-400',

  // Neutral
  'Not Started': 'bg-zinc-500/10 text-zinc-600 ring-zinc-500/20 dark:text-zinc-400',
  Inactive: 'bg-zinc-500/10 text-zinc-600 ring-zinc-500/20 dark:text-zinc-400',
  Beginner: 'bg-zinc-500/10 text-zinc-600 ring-zinc-500/20 dark:text-zinc-400',
  Low: 'bg-zinc-500/10 text-zinc-600 ring-zinc-500/20 dark:text-zinc-400',

  // Negative / Critical
  Rejected: 'bg-rose-500/10 text-rose-600 ring-rose-500/20 dark:text-rose-400',
  Overdue: 'bg-rose-500/10 text-rose-600 ring-rose-500/20 dark:text-rose-400',
  Suspended: 'bg-rose-500/10 text-rose-600 ring-rose-500/20 dark:text-rose-400',
  Absent: 'bg-rose-500/10 text-rose-600 ring-rose-500/20 dark:text-rose-400',
  Urgent: 'bg-rose-500/10 text-rose-600 ring-rose-500/20 dark:text-rose-400'
};

export function StatusBadge({ value, className = '' }) {
  const label = value ?? 'Unknown';
  const tone =
    STATUS_STYLES[label] ||
    'bg-zinc-500/10 text-zinc-600 ring-zinc-500/20 dark:text-zinc-400';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${tone} ${className}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-80" />
      {label}
    </span>
  );
}
