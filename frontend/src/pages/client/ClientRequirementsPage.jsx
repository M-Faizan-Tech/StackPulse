import React, { useEffect, useState } from 'react';
import { Pencil, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { AppShell } from '../../components/layout/AppShell';
import { DataTable } from '../../components/ui/DataTable';
import { Drawer } from '../../components/ui/Drawer';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { clientApi, getErrorMessage } from '../../services/api';
import { formatCurrency } from '../../utils/formatters';

const EMPTY_REQ = {
  title: '',
  description: '',
  document_url: '',
  execution_type: 'In-House',
  estimated_cost: '',
  estimated_days: ''
};

export function ClientRequirementsPage() {
  const [requirements, setRequirements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_REQ);
  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await clientApi.getRequirements();
      setRequirements(res.requirements || []);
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
    setForm(EMPTY_REQ);
    setDrawerOpen(true);
  };

  const openEdit = (req) => {
    setEditing(req);
    setForm({
      title: req.title || '',
      description: req.description || '',
      document_url: req.document_url || '',
      execution_type: req.execution_type || 'In-House',
      estimated_cost: req.estimated_cost ?? '',
      estimated_days: req.estimated_days ?? ''
    });
    setDrawerOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    const payload = {
      title: form.title,
      description: form.description || null,
      document_url: form.document_url || null,
      execution_type: form.execution_type,
      estimated_cost: form.estimated_cost !== '' ? Number(form.estimated_cost) : null,
      estimated_days: form.estimated_days !== '' ? Number(form.estimated_days) : null
    };

    try {
      if (editing) {
        await clientApi.updateRequirement(editing.requirement_id, payload);
        toast.success('Requirement updated.');
      } else {
        await clientApi.createRequirement(payload);
        toast.success('Requirement submitted for review.');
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
    { key: 'requirement_id', label: 'ID', render: (r) => <span className="font-mono text-xs">#{r.requirement_id}</span> },
    {
      key: 'title',
      label: 'Title',
      render: (r) => (
        <div>
          <p className="font-semibold text-zinc-900 dark:text-zinc-100">{r.title}</p>
          <p className="max-w-sm truncate text-xs text-zinc-500">{r.description || 'No description'}</p>
        </div>
      )
    },
    { key: 'execution_type', label: 'Execution', render: (r) => <StatusBadge value={r.execution_type} /> },
    {
      key: 'estimated_cost',
      label: 'Est. Budget',
      render: (r) => <span className="tabular-nums">{r.estimated_cost != null ? formatCurrency(r.estimated_cost) : '—'}</span>
    },
    {
      key: 'estimated_days',
      label: 'Est. Days',
      render: (r) => <span className="tabular-nums">{r.estimated_days ? `${r.estimated_days}d` : '—'}</span>
    },
    { key: 'approval_status', label: 'Status', render: (r) => <StatusBadge value={r.approval_status} /> },
    {
      key: 'actions',
      label: '',
      sortable: false,
      render: (r) =>
        r.approval_status === 'Pending' ? (
          <button type="button" onClick={() => openEdit(r)} className="btn-ghost p-2" title="Edit pending requirement">
            <Pencil className="h-4 w-4" />
          </button>
        ) : (
          <span className="text-[11px] text-zinc-400">Locked</span>
        )
    }
  ];

  return (
    <AppShell
      title="My Requirements"
      subtitle="Submit new project briefs and track approval status. Pending requirements can be edited anytime."
    >
      <DataTable
        data={requirements}
        columns={columns}
        loading={loading}
        searchPlaceholder="Search requirement title or description..."
        searchKeys={['title', 'description']}
        filters={[
          { key: 'approval_status', label: 'Statuses', options: ['Pending', 'Approved', 'Rejected'] },
          { key: 'execution_type', label: 'Execution', options: ['In-House', 'Outsource'] }
        ]}
        actions={
          <button type="button" onClick={openCreate} className="btn-primary">
            <Plus className="h-4 w-4" /> Submit Requirement
          </button>
        }
      />

      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={editing ? `Edit Requirement #${editing.requirement_id}` : 'Submit New Requirement'}
        subtitle="Only Pending requirements can be modified after submission."
        footer={
          <>
            <button type="button" onClick={() => setDrawerOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" form="client-req-form" disabled={saving} className="btn-primary">
              {saving ? 'Submitting...' : editing ? 'Save Changes' : 'Submit Requirement'}
            </button>
          </>
        }
      >
        <form id="client-req-form" onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-zinc-600 dark:text-zinc-400">
              Project Title *
            </label>
            <input
              type="text"
              required
              maxLength={200}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="E-commerce Mobile App v2"
              className="input-field"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-zinc-600 dark:text-zinc-400">
              Execution Preference *
            </label>
            <select
              value={form.execution_type}
              onChange={(e) => setForm({ ...form, execution_type: e.target.value })}
              className="input-field"
            >
              <option value="In-House">In-House</option>
              <option value="Outsource">Outsource</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-zinc-600 dark:text-zinc-400">
                Estimated Budget ($)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.estimated_cost}
                onChange={(e) => setForm({ ...form, estimated_cost: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-zinc-600 dark:text-zinc-400">
                Estimated Days
              </label>
              <input
                type="number"
                min="1"
                step="1"
                value={form.estimated_days}
                onChange={(e) => setForm({ ...form, estimated_days: e.target.value })}
                className="input-field"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-zinc-600 dark:text-zinc-400">
              Specification Document URL
            </label>
            <input
              type="text"
              maxLength={255}
              value={form.document_url}
              onChange={(e) => setForm({ ...form, document_url: e.target.value })}
              placeholder="https://docs.example.com/prd"
              className="input-field"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-zinc-600 dark:text-zinc-400">
              Scope &amp; Objectives
            </label>
            <textarea
              rows={4}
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
