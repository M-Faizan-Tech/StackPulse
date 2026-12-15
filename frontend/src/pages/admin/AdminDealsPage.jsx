import React, { useEffect, useMemo, useState } from 'react';
import { Pencil, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { AppShell } from '../../components/layout/AppShell';
import { DataTable } from '../../components/ui/DataTable';
import { Drawer } from '../../components/ui/Drawer';
import { adminApi, getErrorMessage } from '../../services/api';
import { formatCurrency, formatDate, toInputDate } from '../../utils/formatters';

const EMPTY_FORM = {
  client_id: '',
  requirement_id: '',
  total_agreed_amount: '',
  advance_paid: '0',
  contract_pdf_path: '',
  deal_date: '',
  target_completion_date: ''
};

export function AdminDealsPage() {
  const [deals, setDeals] = useState([]);
  const [clients, setClients] = useState([]);
  const [requirements, setRequirements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [dealsRes, clientsRes, reqsRes] = await Promise.all([
        adminApi.getDeals(),
        adminApi.getClients(),
        adminApi.getRequirements()
      ]);
      setDeals(dealsRes.deals || []);
      setClients(clientsRes.clients || []);
      setRequirements(reqsRes.requirements || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const enrichedDeals = useMemo(() => {
    const clientMap = Object.fromEntries(clients.map((c) => [c.client_id, c]));
    const reqMap = Object.fromEntries(requirements.map((r) => [r.requirement_id, r]));
    return deals.map((d) => ({
      ...d,
      company_name: clientMap[d.client_id]?.company_name || `Client #${d.client_id}`,
      requirement_title: reqMap[d.requirement_id]?.title || `Requirement #${d.requirement_id}`
    }));
  }, [deals, clients, requirements]);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setDrawerOpen(true);
  };

  const openEdit = (deal) => {
    setEditing(deal);
    setForm({
      client_id: String(deal.client_id || ''),
      requirement_id: String(deal.requirement_id || ''),
      total_agreed_amount: String(deal.total_agreed_amount ?? ''),
      advance_paid: String(deal.advance_paid ?? 0),
      contract_pdf_path: deal.contract_pdf_path || '',
      deal_date: toInputDate(deal.deal_date),
      target_completion_date: toInputDate(deal.target_completion_date)
    });
    setDrawerOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    const payload = {
      client_id: Number(form.client_id),
      requirement_id: Number(form.requirement_id),
      total_agreed_amount: Number(form.total_agreed_amount),
      advance_paid: Number(form.advance_paid || 0),
      contract_pdf_path: form.contract_pdf_path || null,
      deal_date: form.deal_date || null,
      target_completion_date: form.target_completion_date || null
    };

    try {
      if (editing) {
        await adminApi.updateDeal(editing.deal_id, payload);
        toast.success('Deal updated successfully.');
      } else {
        await adminApi.createDeal(payload);
        toast.success('Deal created successfully.');
      }
      setDrawerOpen(false);
      loadAll();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    {
      key: 'deal_id',
      label: 'Deal',
      render: (r) => <span className="font-mono text-xs text-zinc-500">#{r.deal_id}</span>
    },
    {
      key: 'company_name',
      label: 'Client & Requirement',
      render: (r) => (
        <div className="max-w-xs">
          <p className="truncate font-semibold text-zinc-900 dark:text-zinc-100">{r.company_name}</p>
          <p className="truncate text-xs text-zinc-500">{r.requirement_title}</p>
        </div>
      )
    },
    {
      key: 'total_agreed_amount',
      label: 'Agreed Amount',
      render: (r) => (
        <span className="font-bold tabular-nums text-zinc-900 dark:text-white">
          {formatCurrency(r.total_agreed_amount)}
        </span>
      )
    },
    {
      key: 'advance_paid',
      label: 'Advance Paid',
      render: (r) => {
        const total = Number(r.total_agreed_amount || 0);
        const adv = Number(r.advance_paid || 0);
        const pct = total > 0 ? Math.min(100, Math.round((adv / total) * 100)) : 0;
        return (
          <div className="w-36">
            <div className="flex justify-between text-xs tabular-nums">
              <span className="font-medium text-emerald-600 dark:text-emerald-400">
                {formatCurrency(adv)}
              </span>
              <span className="text-zinc-400">{pct}%</span>
            </div>
            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
              <div className="h-full rounded-full bg-emerald-500" style={{ width: `${pct}%` }} />
            </div>
          </div>
        );
      }
    },
    {
      key: 'deal_date',
      label: 'Deal Date',
      render: (r) => <span className="text-xs">{formatDate(r.deal_date)}</span>
    },
    {
      key: 'target_completion_date',
      label: 'Target Completion',
      render: (r) => <span className="text-xs">{formatDate(r.target_completion_date)}</span>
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
          title="Edit deal"
        >
          <Pencil className="h-4 w-4" />
        </button>
      )
    }
  ];

  return (
    <AppShell
      title="Financial Deals"
      subtitle="Track signed project contracts, agreed deal amounts, advance collections, and target delivery dates."
    >
      <DataTable
        data={enrichedDeals}
        columns={columns}
        loading={loading}
        searchPlaceholder="Search deal ID, client, requirement..."
        searchKeys={['deal_id', 'company_name', 'requirement_title']}
        actions={
          <button type="button" onClick={openCreate} className="btn-primary">
            <Plus className="h-4 w-4" />
            New Deal
          </button>
        }
      />

      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={editing ? `Edit Deal #${editing.deal_id}` : 'Create Financial Deal'}
        subtitle="Links a client and an approved requirement (1:1 unique requirement)."
        footer={
          <>
            <button type="button" onClick={() => setDrawerOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" form="deal-form" disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Deal'}
            </button>
          </>
        }
      >
        <form id="deal-form" onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-zinc-600 dark:text-zinc-400">
              Client *
            </label>
            <select
              required
              value={form.client_id}
              onChange={(e) => setForm({ ...form, client_id: e.target.value })}
              className="input-field"
            >
              <option value="">Select client...</option>
              {clients.map((c) => (
                <option key={c.client_id} value={c.client_id}>
                  #{c.client_id} — {c.company_name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-zinc-600 dark:text-zinc-400">
              Requirement *
            </label>
            <select
              required
              value={form.requirement_id}
              onChange={(e) => setForm({ ...form, requirement_id: e.target.value })}
              className="input-field"
            >
              <option value="">Select requirement...</option>
              {requirements.map((req) => (
                <option key={req.requirement_id} value={req.requirement_id}>
                  #{req.requirement_id} — {req.title} ({req.approval_status})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-zinc-600 dark:text-zinc-400">
                Total Agreed Amount *
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                required
                value={form.total_agreed_amount}
                onChange={(e) => setForm({ ...form, total_agreed_amount: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-zinc-600 dark:text-zinc-400">
                Advance Paid
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.advance_paid}
                onChange={(e) => setForm({ ...form, advance_paid: e.target.value })}
                className="input-field"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-zinc-600 dark:text-zinc-400">
                Deal Date
              </label>
              <input
                type="date"
                value={form.deal_date}
                onChange={(e) => setForm({ ...form, deal_date: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-zinc-600 dark:text-zinc-400">
                Target Completion Date
              </label>
              <input
                type="date"
                value={form.target_completion_date}
                onChange={(e) => setForm({ ...form, target_completion_date: e.target.value })}
                className="input-field"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-zinc-600 dark:text-zinc-400">
              Contract PDF Path / URL
            </label>
            <input
              type="text"
              value={form.contract_pdf_path}
              onChange={(e) => setForm({ ...form, contract_pdf_path: e.target.value })}
              placeholder="/contracts/deal-contract.pdf"
              className="input-field"
            />
          </div>
        </form>
      </Drawer>
    </AppShell>
  );
}
