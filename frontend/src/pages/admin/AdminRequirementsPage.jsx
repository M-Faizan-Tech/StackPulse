import React, { useEffect, useState } from 'react';
import { Check, ExternalLink, Eye, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { AppShell } from '../../components/layout/AppShell';
import { DataTable } from '../../components/ui/DataTable';
import { Drawer } from '../../components/ui/Drawer';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { adminApi, getErrorMessage } from '../../services/api';
import { formatCurrency } from '../../utils/formatters';

export function AdminRequirementsPage() {
  const [viewMode, setViewMode] = useState('all'); // 'all' | 'pending'
  const [requirements, setRequirements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [processingId, setProcessingId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = async (mode = viewMode) => {
    setLoading(true);
    try {
      const res =
        mode === 'pending'
          ? await adminApi.getPendingRequirements()
          : await adminApi.getRequirements();
      setRequirements(res.requirements || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(viewMode);
  }, [viewMode]);

  const handleStatusUpdate = async (id, status) => {
    setProcessingId(id);
    try {
      await adminApi.updateRequirementStatus(id, status);
      toast.success(`Requirement #${id} ${status.toLowerCase()}.`);
      if (selected?.requirement_id === id) {
        setSelected((prev) => ({ ...prev, approval_status: status }));
      }
      loadData(viewMode);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setProcessingId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminApi.deleteRequirement(deleteTarget.requirement_id);
      toast.success('Requirement deleted.');
      setDeleteTarget(null);
      if (selected?.requirement_id === deleteTarget.requirement_id) setSelected(null);
      loadData(viewMode);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    {
      key: 'requirement_id',
      label: 'ID',
      render: (r) => <span className="font-mono text-xs text-zinc-500">#{r.requirement_id}</span>
    },
    {
      key: 'title',
      label: 'Requirement',
      render: (r) => (
        <div className="max-w-xs">
          <p className="truncate font-semibold text-zinc-900 dark:text-zinc-100">{r.title}</p>
          <p className="truncate text-xs text-zinc-500">
            {r.company_name} &bull; {r.contact_person}
          </p>
        </div>
      )
    },
    {
      key: 'execution_type',
      label: 'Execution',
      render: (r) => <StatusBadge value={r.execution_type} />
    },
    {
      key: 'estimated_cost',
      label: 'Est. Cost',
      render: (r) => (
        <span className="font-semibold tabular-nums">
          {r.estimated_cost != null ? formatCurrency(r.estimated_cost) : '—'}
        </span>
      )
    },
    {
      key: 'estimated_days',
      label: 'Timeline',
      render: (r) => (
        <span className="text-xs tabular-nums text-zinc-500">
          {r.estimated_days ? `${r.estimated_days} days` : '—'}
        </span>
      )
    },
    {
      key: 'approval_status',
      label: 'Approval',
      render: (r) => <StatusBadge value={r.approval_status} />
    },
    {
      key: 'actions',
      label: '',
      sortable: false,
      render: (r) => (
        <div className="flex items-center justify-end gap-1">
          {r.approval_status === 'Pending' && (
            <>
              <button
                type="button"
                disabled={processingId === r.requirement_id}
                onClick={(e) => {
                  e.stopPropagation();
                  handleStatusUpdate(r.requirement_id, 'Approved');
                }}
                className="rounded-lg bg-emerald-500/10 p-1.5 text-emerald-600 hover:bg-emerald-500/20 dark:text-emerald-400"
                title="Approve requirement"
              >
                <Check className="h-4 w-4" />
              </button>
              <button
                type="button"
                disabled={processingId === r.requirement_id}
                onClick={(e) => {
                  e.stopPropagation();
                  handleStatusUpdate(r.requirement_id, 'Rejected');
                }}
                className="rounded-lg bg-rose-500/10 p-1.5 text-rose-600 hover:bg-rose-500/20 dark:text-rose-400"
                title="Reject requirement"
              >
                <X className="h-4 w-4" />
              </button>
            </>
          )}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setSelected(r);
            }}
            className="btn-ghost p-1.5"
            title="Inspect details"
          >
            <Eye className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setDeleteTarget(r);
            }}
            className="btn-ghost p-1.5 text-rose-500 hover:bg-rose-500/10 hover:text-rose-500"
            title="Delete requirement"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      )
    }
  ];

  return (
    <AppShell
      title="Requirements Intake"
      subtitle="Review incoming project briefs, validate In-House/Outsource routing, and approve scopes."
    >
      <div className="mb-4 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setViewMode('all')}
          className={viewMode === 'all' ? 'btn-primary' : 'btn-secondary'}
        >
          All Requirements
        </button>
        <button
          type="button"
          onClick={() => setViewMode('pending')}
          className={viewMode === 'pending' ? 'btn-primary' : 'btn-secondary'}
        >
          Pending Approval Queue
        </button>
      </div>

      <DataTable
        data={requirements}
        columns={columns}
        loading={loading}
        searchPlaceholder="Search title, company, contact..."
        searchKeys={['title', 'company_name', 'contact_person', 'email']}
        filters={[
          { key: 'execution_type', label: 'Execution', options: ['In-House', 'Outsource'] },
          { key: 'approval_status', label: 'Statuses', options: ['Pending', 'Approved', 'Rejected'] }
        ]}
        onRowClick={(row) => setSelected(row)}
      />

      <Drawer
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.title || 'Requirement Details'}
        subtitle={
          selected
            ? `Requirement #${selected.requirement_id} • ${selected.company_name || `Client #${selected.client_id}`}`
            : ''
        }
        footer={
          selected?.approval_status === 'Pending' && (
            <>
              <button
                type="button"
                disabled={processingId === selected.requirement_id}
                onClick={() => handleStatusUpdate(selected.requirement_id, 'Rejected')}
                className="btn-secondary text-rose-600 dark:text-rose-400"
              >
                Reject Scope
              </button>
              <button
                type="button"
                disabled={processingId === selected.requirement_id}
                onClick={() => handleStatusUpdate(selected.requirement_id, 'Approved')}
                className="btn-primary"
              >
                Approve Requirement
              </button>
            </>
          )
        }
      >
        {selected && (
          <div className="space-y-5 text-sm">
            <div className="flex flex-wrap gap-2">
              <StatusBadge value={selected.approval_status} />
              <StatusBadge value={selected.execution_type} />
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
              <div>
                <p className="text-xs text-zinc-500">Estimated Cost</p>
                <p className="mt-1 font-bold tabular-nums">
                  {selected.estimated_cost != null ? formatCurrency(selected.estimated_cost) : '—'}
                </p>
              </div>
              <div>
                <p className="text-xs text-zinc-500">Estimated Duration</p>
                <p className="mt-1 font-bold tabular-nums">
                  {selected.estimated_days ? `${selected.estimated_days} days` : '—'}
                </p>
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                Description
              </p>
              <p className="mt-2 whitespace-pre-line leading-relaxed text-zinc-700 dark:text-zinc-300">
                {selected.description || 'No description provided.'}
              </p>
            </div>

            {selected.document_url && (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  Attached Specification
                </p>
                <a
                  href={selected.document_url}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-500 hover:underline"
                >
                  {selected.document_url}
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            )}
          </div>
        )}
      </Drawer>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete Requirement #${deleteTarget?.requirement_id}?`}
        description="Are you sure you want to permanently remove this requirement?"
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </AppShell>
  );
}
