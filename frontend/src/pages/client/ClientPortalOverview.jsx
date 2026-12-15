import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Briefcase,
  Building2,
  CheckCircle2,
  ClipboardList,
  DollarSign,
  Flag,
  Receipt
} from 'lucide-react';
import { toast } from 'sonner';
import { AppShell } from '../../components/layout/AppShell';
import { KpiCard } from '../../components/ui/KpiCard';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { clientApi, getErrorMessage } from '../../services/api';
import { formatCurrency, formatDate, formatNumber } from '../../utils/formatters';

export function ClientPortalOverview() {
  const [loading, setLoading] = useState(true);
  const [dash, setDash] = useState(null);
  const [profile, setProfile] = useState(null);
  const [milestones, setMilestones] = useState([]);

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      clientApi.getDashboard(),
      clientApi.getProfile(),
      clientApi.getMilestones()
    ])
      .then(([dRes, pRes, mRes]) => {
        if (!active) return;
        if (dRes.status === 'fulfilled') setDash(dRes.value.dashboard);
        else toast.error(getErrorMessage(dRes.reason));

        if (pRes.status === 'fulfilled') setProfile(pRes.value.profile);
        if (mRes.status === 'fulfilled') setMilestones(mRes.value.milestones || []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <AppShell
      title="Client Portal Overview"
      subtitle="Track your submitted project requirements, milestone deliverables, and billing status."
    >
      {/* Profile Banner */}
      <div className="glass-card mb-6 flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-500/10 text-indigo-500">
            <Building2 className="h-6 w-6" />
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="text-lg font-bold text-zinc-900 dark:text-white">
                {profile?.company_name || 'Your Organization'}
              </h2>
              {profile?.status && <StatusBadge value={profile.status} />}
            </div>
            <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
              {profile?.contact_person} &bull; {profile?.email} &bull; {profile?.client_type}
            </p>
          </div>
        </div>
        <div className="flex gap-2.5">
          <Link to="/portal/requirements" className="btn-primary">
            Submit Requirement <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <KpiCard
          loading={loading}
          title="Requirements"
          value={formatNumber(dash?.totalRequirements)}
          subtitle="Submitted scopes"
          icon={ClipboardList}
          accent="indigo"
        />
        <KpiCard
          loading={loading}
          title="Active Deals"
          value={formatNumber(dash?.totalDeals)}
          subtitle="Signed contracts"
          icon={Briefcase}
          accent="violet"
        />
        <KpiCard
          loading={loading}
          title="Milestones"
          value={`${formatNumber(dash?.completedMilestones)} / ${formatNumber(dash?.totalMilestones)}`}
          subtitle={`${formatNumber(dash?.milestonesInProgress)} in progress`}
          icon={Flag}
          accent="sky"
        />
        <KpiCard
          loading={loading}
          title="Unpaid Invoices"
          value={formatNumber(dash?.unpaidInvoices)}
          subtitle="Awaiting settlement"
          icon={Receipt}
          accent="amber"
        />
        <KpiCard
          loading={loading}
          title="Total Paid"
          value={formatCurrency(dash?.totalPaid, true)}
          subtitle="Recorded payments"
          icon={DollarSign}
          accent="emerald"
        />
      </div>

      {/* Milestones Feed */}
      <div className="surface-card mt-6 p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-indigo-500" />
            <h3 className="text-base font-bold text-zinc-900 dark:text-white">
              Recent Project Milestones
            </h3>
          </div>
          <Link to="/portal/projects" className="text-xs font-medium text-indigo-500 hover:underline">
            View all deals &amp; milestones
          </Link>
        </div>

        <div className="mt-4 divide-y divide-zinc-200/70 dark:divide-zinc-800/70">
          {loading ? (
            <p className="py-8 text-center text-xs text-zinc-400">Loading milestones...</p>
          ) : milestones.length === 0 ? (
            <p className="py-8 text-center text-xs text-zinc-500">
              No milestones scheduled for your deals yet.
            </p>
          ) : (
            milestones.slice(0, 6).map((m) => (
              <div key={m.milestone_id} className="flex items-center justify-between gap-4 py-3.5">
                <div>
                  <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                    {m.milestone_name}
                  </p>
                  <p className="text-xs text-zinc-500">
                    Deal #{m.deal_id} &bull; Due {formatDate(m.due_date)}
                  </p>
                </div>
                <div className="flex items-center gap-3">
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
    </AppShell>
  );
}
