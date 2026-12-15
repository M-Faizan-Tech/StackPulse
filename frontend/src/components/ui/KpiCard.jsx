import React from 'react';

export function KpiCard({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
  accent = 'indigo',
  loading = false
}) {
  const accentMap = {
    indigo: 'bg-indigo-500/10 text-indigo-500 dark:text-indigo-400 ring-indigo-500/20',
    emerald: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 ring-emerald-500/20',
    amber: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 ring-amber-500/20',
    rose: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 ring-rose-500/20',
    violet: 'bg-violet-500/10 text-violet-600 dark:text-violet-400 ring-violet-500/20',
    sky: 'bg-sky-500/10 text-sky-600 dark:text-sky-400 ring-sky-500/20'
  };

  if (loading) {
    return (
      <div className="surface-card p-5">
        <div className="flex items-start justify-between">
          <div className="space-y-2.5 w-2/3">
            <div className="h-3.5 w-24 animate-pulse rounded bg-zinc-200 dark:bg-zinc-800" />
            <div className="h-7 w-28 animate-pulse rounded bg-zinc-200 dark:bg-zinc-800" />
            <div className="h-3 w-32 animate-pulse rounded bg-zinc-200 dark:bg-zinc-800" />
          </div>
          <div className="h-10 w-10 animate-pulse rounded-xl bg-zinc-200 dark:bg-zinc-800" />
        </div>
      </div>
    );
  }

  return (
    <div className="surface-card group p-5 hover:border-zinc-300 dark:hover:border-zinc-700">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            {title}
          </p>
          <p className="mt-2 truncate text-2xl font-bold tracking-tight text-zinc-900 tabular-nums dark:text-white">
            {value}
          </p>
          {(subtitle || trend) && (
            <div className="mt-1.5 flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
              {trend && (
                <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                  {trend}
                </span>
              )}
              {subtitle && <span className="truncate">{subtitle}</span>}
            </div>
          )}
        </div>
        {Icon && (
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset transition-transform duration-200 group-hover:scale-105 ${
              accentMap[accent] || accentMap.indigo
            }`}
          >
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
    </div>
  );
}
