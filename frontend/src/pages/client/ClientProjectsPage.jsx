import React, { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { AppShell } from '../../components/layout/AppShell';
import { DataTable } from '../../components/ui/DataTable';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { clientApi, getErrorMessage } from '../../services/api';
import { formatCurrency, formatDate } from '../../utils/formatters';

export function ClientProjectsPage() {
  const [deals, setDeals] = useState([]);
  const [milestones, setMilestones] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([clientApi.getDeals(), clientApi.getMilestones()])
      .then(([dRes, mRes]) => {
        if (!active) return;
        setDeals(dRes.deals || []);
        setMilestones(mRes.milestones || []);
      })
      .catch((err) => toast.error(getErrorMessage(err)))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <AppShell
      title="Deals & Project Milestones"
      subtitle="View your active agreements and monitor delivery milestones in real time."
    >
      <div className="space-y-6">
        <div>
          <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-zinc-500">
            Active Deals
          </h2>
          <DataTable
            data={deals}
            loading={loading}
            searchPlaceholder="Search deal ID or requirement ID..."
            searchKeys={['deal_id', 'requirement_id']}
            initialPageSize={5}
            columns={[
              { key: 'deal_id', label: 'Deal', render: (r) => <span className="font-mono text-xs font-semibold">#{r.deal_id}</span> },
              { key: 'requirement_id', label: 'Requirement', render: (r) => `REQ-${r.requirement_id}` },
              { key: 'total_agreed_amount', label: 'Agreed Total', render: (r) => <span className="font-bold tabular-nums">{formatCurrency(r.total_agreed_amount)}</span> },
              { key: 'advance_paid', label: 'Advance Paid', render: (r) => <span className="tabular-nums text-emerald-500">{formatCurrency(r.advance_paid)}</span> },
              { key: 'deal_date', label: 'Start Date', render: (r) => formatDate(r.deal_date) },
              { key: 'target_completion_date', label: 'Target Completion', render: (r) => formatDate(r.target_completion_date) }
            ]}
          />
        </div>

        <div>
          <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-zinc-500">
            Delivery Milestones
          </h2>
          <DataTable
            data={milestones}
            loading={loading}
            searchPlaceholder="Search milestone name or deal ID..."
            searchKeys={['milestone_name', 'deal_id']}
            filters={[
              {
                key: 'status',
                label: 'Statuses',
                options: ['Not Started', 'In Progress', 'Ready for Demo', 'Completed']
              }
            ]}
            columns={[
              { key: 'milestone_id', label: 'ID', render: (r) => <span className="font-mono text-xs">#{r.milestone_id}</span> },
              {
                key: 'milestone_name',
                label: 'Milestone',
                render: (r) => (
                  <div>
                    <p className="font-semibold text-zinc-900 dark:text-zinc-100">{r.milestone_name}</p>
                    <p className="max-w-md truncate text-xs text-zinc-500">{r.description || '—'}</p>
                  </div>
                )
              },
              { key: 'deal_id', label: 'Deal', render: (r) => `Deal #${r.deal_id}` },
              { key: 'amount_percentage', label: 'Weight', render: (r) => <span className="tabular-nums font-semibold">{r.amount_percentage}%</span> },
              { key: 'due_date', label: 'Due Date', render: (r) => formatDate(r.due_date) },
              { key: 'status', label: 'Status', render: (r) => <StatusBadge value={r.status} /> }
            ]}
          />
        </div>
      </div>
    </AppShell>
  );
}
