import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import {
  Activity,
  ArrowUpRight,
  Briefcase,
  CheckCircle2,
  ClipboardList,
  DollarSign,
  Flag,
  Receipt,
  Users
} from 'lucide-react';
import { toast } from 'sonner';
import { AppShell } from '../../components/layout/AppShell';
import { KpiCard } from '../../components/ui/KpiCard';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { adminApi } from '../../services/api';
import { formatCurrency, formatDate, formatDateTime, formatNumber } from '../../utils/formatters';

const STATUS_COLORS = {
  'Not Started': '#71717a',
  'In Progress': '#6366f1',
  'Ready for Demo': '#8b5cf6',
  Completed: '#10b981'
};

export function AdminOverviewPage() {
  const [loading, setLoading] = useState(true);
  const [dashboard, setDashboard] = useState(null);
  const [deals, setDeals] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [milestones, setMilestones] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.allSettled([
      adminApi.getDashboard(),
      adminApi.getDeals(),
      adminApi.getInvoices(),
      adminApi.getMilestones(),
      adminApi.getAuditLogs()
    ])
      .then(([dashRes, dealsRes, invRes, msRes, logsRes]) => {
        if (!active) return;
        if (dashRes.status === 'fulfilled') setDashboard(dashRes.value.dashboard);
        else toast.error(dashRes.reason?.message || 'Failed to load dashboard metrics.');

        if (dealsRes.status === 'fulfilled') setDeals(dealsRes.value.deals || []);
        if (invRes.status === 'fulfilled') setInvoices(invRes.value.invoices || []);
        if (msRes.status === 'fulfilled') setMilestones(msRes.value.milestones || []);
        if (logsRes.status === 'fulfilled') setAuditLogs(logsRes.value.logs || []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const computed = useMemo(() => {
    const totalDealsValue = deals.reduce((sum, d) => sum + Number(d.total_agreed_amount || 0), 0);
    const totalAdvance = deals.reduce((sum, d) => sum + Number(d.advance_paid || 0), 0);
    const pendingInvoices = invoices.filter((i) => i.payment_status !== 'Paid');
    const pendingInvoiceValue = pendingInvoices.reduce(
      (sum, i) => sum + Number(i.amount || 0) + Number(i.tax || 0),
      0
    );
    const completedMilestones = milestones.filter((m) => m.status === 'Completed').length;

    // Revenue chart grouped by month of deal_date
    const monthlyMap = {};
    deals.forEach((d) => {
      const dateStr = d.deal_date;
      if (!dateStr) return;
      const dt = new Date(dateStr);
      if (Number.isNaN(dt.getTime())) return;
      const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
      const label = dt.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
      if (!monthlyMap[key]) {
        monthlyMap[key] = { key, month: label, agreed: 0, advance: 0 };
      }
      monthlyMap[key].agreed += Number(d.total_agreed_amount || 0);
      monthlyMap[key].advance += Number(d.advance_paid || 0);
    });

    const revenueSeries = Object.values(monthlyMap)
      .sort((a, b) => a.key.localeCompare(b.key))
      .slice(-8);

    // Milestone status breakdown
    const msCounts = ['Not Started', 'In Progress', 'Ready for Demo', 'Completed'].map(
      (status) => ({
        status,
        count: milestones.filter((m) => m.status === status).length
      })
    );

    // Upcoming milestones
    const upcomingMilestones = [...milestones]
      .filter((m) => m.status !== 'Completed')
      .sort((a, b) => {
        if (!a.due_date) return 1;
        if (!b.due_date) return -1;
        return new Date(a.due_date) - new Date(b.due_date);
      })
      .slice(0, 5);

    return {
      totalDealsValue,
      totalAdvance,
      pendingInvoicesCount: pendingInvoices.length,
      pendingInvoiceValue,
      completedMilestones,
      revenueSeries,
      msCounts,
      upcomingMilestones
    };
  }, [deals, invoices, milestones]);

  return (
    <AppShell
      title="Executive Overview"
      subtitle="Real-time operational telemetry across clients, revenue deals, milestones, and invoices."
    >
      {/* Top KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <KpiCard
          loading={loading}
          title="Total Clients"
          value={formatNumber(dashboard?.total_clients)}
          subtitle={`${formatNumber(dashboard?.total_developers)} active developers`}
          icon={Users}
          accent="indigo"
        />
        <KpiCard
          loading={loading}
          title="Active Deals"
          value={formatNumber(dashboard?.total_deals)}
          subtitle={`${formatNumber(dashboard?.pending_requirements)} pending scopes`}
          icon={Briefcase}
          accent="violet"
        />
        <KpiCard
          loading={loading}
          title="Deals Value"
          value={formatCurrency(computed.totalDealsValue, true)}
          subtitle={`${formatCurrency(computed.totalAdvance, true)} advance paid`}
          icon={DollarSign}
          accent="emerald"
        />
        <KpiCard
          loading={loading}
          title="Pending Invoices"
          value={formatNumber(computed.pendingInvoicesCount)}
          subtitle={`${formatCurrency(computed.pendingInvoiceValue, true)} outstanding`}
          icon={Receipt}
          accent="amber"
        />
        <KpiCard
          loading={loading}
          title="Completed Milestones"
          value={formatNumber(computed.completedMilestones)}
          subtitle={`of ${formatNumber(milestones.length)} tracked`}
          icon={Flag}
          accent="sky"
        />
      </div>

      {/* Charts Row */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <div className="surface-card p-6 lg:col-span-8">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-zinc-900 dark:text-white">
                Revenue &amp; Deals Overview
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Agreed contract value vs. advance payments collected across recent months
              </p>
            </div>
            <Link
              to="/dashboard/deals"
              className="btn-ghost text-xs text-indigo-600 dark:text-indigo-400"
            >
              View Deals <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-5 h-72 w-full">
            {loading ? (
              <div className="h-full w-full animate-pulse rounded-xl bg-zinc-100 dark:bg-zinc-800/50" />
            ) : computed.revenueSeries.length === 0 ? (
              <div className="flex h-full items-center justify-center text-xs text-zinc-500">
                No dated deal records available to plot.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={computed.revenueSeries}>
                  <defs>
                    <linearGradient id="agreedGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="advanceGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(113,113,122,0.18)" />
                  <XAxis dataKey="month" stroke="#71717a" fontSize={12} tickLine={false} />
                  <YAxis
                    stroke="#71717a"
                    fontSize={12}
                    tickLine={false}
                    tickFormatter={(v) => formatCurrency(v, true)}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#18181b',
                      borderColor: '#27272a',
                      borderRadius: '12px',
                      color: '#f4f4f5',
                      fontSize: '12px'
                    }}
                    formatter={(val) => formatCurrency(val)}
                  />
                  <Area
                    type="monotone"
                    dataKey="agreed"
                    name="Agreed Value"
                    stroke="#6366f1"
                    strokeWidth={2}
                    fill="url(#agreedGrad)"
                  />
                  <Area
                    type="monotone"
                    dataKey="advance"
                    name="Advance Paid"
                    stroke="#10b981"
                    strokeWidth={2}
                    fill="url(#advanceGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Milestone Breakdown */}
        <div className="surface-card p-6 lg:col-span-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-zinc-900 dark:text-white">
                Milestone Status
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Delivery distribution across active deals
              </p>
            </div>
            <Link
              to="/dashboard/milestones"
              className="btn-ghost text-xs text-indigo-600 dark:text-indigo-400"
            >
              Manage <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-5 h-72 w-full">
            {loading ? (
              <div className="h-full w-full animate-pulse rounded-xl bg-zinc-100 dark:bg-zinc-800/50" />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={computed.msCounts} layout="vertical" margin={{ left: 10, right: 16 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(113,113,122,0.15)" horizontal={false} />
                  <XAxis type="number" stroke="#71717a" fontSize={12} allowDecimals={false} />
                  <YAxis
                    type="category"
                    dataKey="status"
                    stroke="#71717a"
                    fontSize={11}
                    width={100}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#18181b',
                      borderColor: '#27272a',
                      borderRadius: '12px',
                      color: '#f4f4f5',
                      fontSize: '12px'
                    }}
                  />
                  <Bar dataKey="count" name="Milestones" radius={[0, 8, 8, 0]}>
                    {computed.msCounts.map((entry) => (
                      <Cell key={entry.status} fill={STATUS_COLORS[entry.status] || '#6366f1'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Feeds */}
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {/* Upcoming Milestones */}
        <div className="surface-card p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-indigo-500" />
              <h2 className="text-base font-bold text-zinc-900 dark:text-white">
                Upcoming Milestones
              </h2>
            </div>
            <Link to="/dashboard/milestones" className="text-xs font-medium text-indigo-500 hover:underline">
              See all
            </Link>
          </div>

          <div className="mt-4 divide-y divide-zinc-200/70 dark:divide-zinc-800/70">
            {loading ? (
              <p className="py-8 text-center text-xs text-zinc-400">Loading milestones...</p>
            ) : computed.upcomingMilestones.length === 0 ? (
              <p className="py-8 text-center text-xs text-zinc-500">
                No upcoming pending milestones.
              </p>
            ) : (
              computed.upcomingMilestones.map((m) => (
                <div key={m.milestone_id} className="flex items-center justify-between gap-3 py-3.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                      {m.milestone_name}
                    </p>
                    <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                      Deal #{m.deal_id} {m.company_name ? `• ${m.company_name}` : ''} • Due{' '}
                      {formatDate(m.due_date)}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2.5">
                    <span className="text-xs font-semibold tabular-nums text-zinc-500">
                      {m.amount_percentage}%
                    </span>
                    <StatusBadge value={m.status} />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Recent Audit Activity */}
        <div className="surface-card p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-emerald-500" />
              <h2 className="text-base font-bold text-zinc-900 dark:text-white">
                Recent System Activity
              </h2>
            </div>
            <Link to="/dashboard/system" className="text-xs font-medium text-indigo-500 hover:underline">
              Audit Logs
            </Link>
          </div>

          <div className="mt-4 divide-y divide-zinc-200/70 dark:divide-zinc-800/70">
            {loading ? (
              <p className="py-8 text-center text-xs text-zinc-400">Loading activity...</p>
            ) : auditLogs.length === 0 ? (
              <div className="flex flex-col items-center py-8 text-center">
                <ClipboardList className="h-6 w-6 text-zinc-400" />
                <p className="mt-2 text-xs text-zinc-500">
                  No audit activity logs recorded yet.
                </p>
              </div>
            ) : (
              auditLogs.slice(0, 5).map((log) => (
                <div key={log.log_id} className="flex items-start justify-between gap-3 py-3.5">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="rounded-md bg-zinc-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                        {log.action_type || 'EVENT'}
                      </span>
                      <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                        {log.table_name} #{log.record_id}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-xs text-zinc-600 dark:text-zinc-300">
                      {log.description || 'System operation recorded'}
                    </p>
                  </div>
                  <span className="shrink-0 text-[11px] text-zinc-400">
                    {formatDateTime(log.created_at)}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
