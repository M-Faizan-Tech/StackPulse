import React, { useEffect, useState } from 'react';
import { Pencil, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { AppShell } from '../../components/layout/AppShell';
import { DataTable } from '../../components/ui/DataTable';
import { Drawer } from '../../components/ui/Drawer';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { adminApi, getErrorMessage } from '../../services/api';
import { formatDate, toInputDate } from '../../utils/formatters';

const MILESTONE_STATUSES = ['Not Started', 'In Progress', 'Ready for Demo', 'Completed'];

const EMPTY_FORM = {
  deal_id: '',
  milestone_name: '',
  description: '',
  due_date: '',
  amount_percentage: '25',
  status: 'Not Started'
};

export function AdminMilestonesPage() {
  const [milestones, setMilestones] = useState([]);
  const [deals, setDeals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [msRes, dealsRes] = await Promise.all([adminApi.getMilestones(), adminApi.getDeals()]);
      setMilestones(msRes.milestones || []);
      setDeals(dealsRes.deals || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setDrawerOpen(true);
  };

  const openEdit = (m) => {
    setEditing(m);
    setForm({
      deal_id: String(m.deal_id || ''),
      milestone_name: m.milestone_name || '',
      description: m.description || '',
      due_date: toInputDate(m.due_date),
      amount_percentage: String(m.amount_percentage ?? 0),
      status: m.status || 'Not Started'
    });
    setDrawerOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    const payload = {
      deal_id: Number(form.deal_id),
      milestone_name: form.milestone_name,
      description: form.description || null,
      due_date: form.due_date || null,
      amount_percentage: Number(form.amount_percentage || 0),
      status: form.status
    };

    try {
      if (editing) {
        await adminApi.updateMilestone(editing.milestone_id, payload);
        toast.success('Milestone updated successfully.');
      } else {
        await adminApi.createMilestone(payload);
        toast.success('Milestone created successfully.');
      }
      setDrawerOpen(false);
      loadData();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    {
      key: 'milestone_id',
      label: 'ID',
      render: (r) => <span className="font-mono text-xs text-zinc-500">#{r.milestone_id}</span>
    },
    {
      key: 'milestone_name',
      label: 'Milestone',
      render: (r) => (
        <div className="max-w-xs">
          <p className="truncate font-semibold text-zinc-900 dark:text-zinc-100">
            {r.milestone_name}
          </p>
          <p className="truncate text-xs text-zinc-500">
            Deal #{r.deal_id} {r.company_name ? `• ${r.company_name}` : ''}
          </p>
        </div>
      )
    },
    {
      key: 'amount_percentage',
      label: 'Weight',
      render: (r) => (
        <div className="flex items-center gap-2">
          <div className="h-1.5 w-16 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
            <div
              className="h-full rounded-full bg-indigo-500"
              style={{ width: `${Math.min(100, Number(r.amount_percentage || 0))}%` }}
            />
          </div>
          <span className="text-xs font-semibold tabular-nums">{r.amount_percentage ?? 0}%</span>
        </div>
      )
    },
    {
      key: 'due_date',
      label: 'Due Date',
      render: (r) => <span className="text-xs">{formatDate(r.due_date)}</span>
    },
    {
      key: 'status',
      label: 'Status',
      render: (r) => <StatusBadge value={r.status} />
    },
    {
      key: 'actions',
      label: '',
      sortable: false,
      render: (r) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            openEdit(r);
          }}
          className="btn-ghost p-2"
          title="Edit milestone"
        >
          <Pencil className="h-4 w-4" />
        </button>
      )
    }
  ];

  return (
    <AppShell
      title="Milestones & Progress Tracking"
      subtitle="Break financial deals into weighted deliverables and track client demo readiness."
    >
      <DataTable
        data={milestones}
        columns={columns}
        loading={loading}
        searchPlaceholder="Search milestone, deal ID, company..."
        searchKeys={['milestone_name', 'deal_id', 'company_name', 'requirement_title']}
        filters={[{ key: 'status', label: 'Statuses', options: MILESTONE_STATUSES }]}
        actions={
          <button type="button" onClick={openCreate} className="btn-primary">
            <Plus className="h-4 w-4" />
            Add Milestone
          </button>
        }
      />

      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={editing ? `Edit Milestone #${editing.milestone_id}` : 'Create Milestone'}
        subtitle="Milestones drive delivery tracking and milestone-linked invoices."
        footer={
          <>
            <button type="button" onClick={() => setDrawerOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" form="milestone-form" disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Milestone'}
            </button>
          </>
        }
      >
        <form id="milestone-form" onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-zinc-600 dark:text-zinc-400">
              Deal *
            </label>
            <select
              required
              value={form.deal_id}
              onChange={(e) => setForm({ ...form, deal_id: e.target.value })}
              className="input-field"
            >
              <option value="">Select deal...</option>
              {deals.map((d) => (
                <option key={d.deal_id} value={d.deal_id}>
                  Deal #{d.deal_id} (Client #{d.client_id})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-zinc-600 dark:text-zinc-400">
              Milestone Name *
            </label>
            <input
              type="text"
              required
              value={form.milestone_name}
              onChange={(e) => setForm({ ...form, milestone_name: e.target.value })}
              placeholder="Phase 2 — Core API Integration"
              className="input-field"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-zinc-600 dark:text-zinc-400">
                Amount Percentage (0–100)
              </label>
              <input
                type="number"
                min="0"
                max="100"
                step="0.01"
                value={form.amount_percentage}
                onChange={(e) => setForm({ ...form, amount_percentage: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-zinc-600 dark:text-zinc-400">
                Due Date
              </label>
              <input
                type="date"
                value={form.due_date}
                onChange={(e) => setForm({ ...form, due_date: e.target.value })}
                className="input-field"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-zinc-600 dark:text-zinc-400">
              Status
            </label>
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              className="input-field"
            >
              {MILESTONE_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-zinc-600 dark:text-zinc-400">
              Description
            </label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="input-field"
            />
          </div>
        </form>
      </Drawer>
    </AppShell>
  );
}
