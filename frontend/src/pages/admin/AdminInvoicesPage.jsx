import React, { useEffect, useState } from 'react';
import { CreditCard, Pencil, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { AppShell } from '../../components/layout/AppShell';
import { DataTable } from '../../components/ui/DataTable';
import { Drawer } from '../../components/ui/Drawer';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { adminApi, getErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { formatCurrency, formatDate, formatDateTime, toInputDate } from '../../utils/formatters';

const PAYMENT_METHODS = ['Bank Transfer', 'Credit Card', 'Cash', 'Online'];
const PAYMENT_STATUSES = ['Unpaid', 'Paid', 'Overdue'];

const EMPTY_INVOICE = {
  deal_id: '',
  milestone_id: '',
  amount: '',
  tax: '0',
  due_date: '',
  payment_method: 'Bank Transfer',
  payment_status: 'Unpaid'
};

export function AdminInvoicesPage() {
  const { user } = useAuth();
  const [invoices, setInvoices] = useState([]);
  const [deals, setDeals] = useState([]);
  const [milestones, setMilestones] = useState([]);
  const [loading, setLoading] = useState(true);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_INVOICE);
  const [saving, setSaving] = useState(false);

  // Payment history & record payment drawer
  const [paymentInvoice, setPaymentInvoice] = useState(null);
  const [payments, setPayments] = useState([]);
  const [loadingPayments, setLoadingPayments] = useState(false);
  const [payForm, setPayForm] = useState({
    payment_amount: '',
    payment_method: 'Bank Transfer',
    transaction_reference: '',
    notes: ''
  });
  const [recordingPayment, setRecordingPayment] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [invRes, dealsRes, msRes] = await Promise.all([
        adminApi.getInvoices(),
        adminApi.getDeals(),
        adminApi.getMilestones()
      ]);
      setInvoices(invRes.invoices || []);
      setDeals(dealsRes.deals || []);
      setMilestones(msRes.milestones || []);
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
    setForm(EMPTY_INVOICE);
    setDrawerOpen(true);
  };

  const openEdit = (inv) => {
    setEditing(inv);
    setForm({
      deal_id: String(inv.deal_id || ''),
      milestone_id: inv.milestone_id ? String(inv.milestone_id) : '',
      amount: String(inv.amount ?? ''),
      tax: String(inv.tax ?? 0),
      due_date: toInputDate(inv.due_date),
      payment_method: inv.payment_method || 'Bank Transfer',
      payment_status: inv.payment_status || 'Unpaid'
    });
    setDrawerOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    const payload = {
      deal_id: Number(form.deal_id),
      milestone_id: form.milestone_id ? Number(form.milestone_id) : null,
      amount: Number(form.amount),
      tax: Number(form.tax || 0),
      due_date: form.due_date || null,
      payment_method: form.payment_method || null,
      payment_status: form.payment_status
    };

    try {
      if (editing) {
        await adminApi.updateInvoice(editing.invoice_id, payload);
        toast.success('Invoice updated successfully.');
      } else {
        await adminApi.createInvoice(payload);
        toast.success('Invoice created successfully.');
      }
      setDrawerOpen(false);
      loadData();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const openPayments = async (inv) => {
    setPaymentInvoice(inv);
    setLoadingPayments(true);
    setPayForm({
      payment_amount: '',
      payment_method: inv.payment_method || 'Bank Transfer',
      transaction_reference: '',
      notes: ''
    });
    try {
      const res = await adminApi.getInvoicePayments(inv.invoice_id);
      setPayments(res.payments || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoadingPayments(false);
    }
  };

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    if (!paymentInvoice) return;
    setRecordingPayment(true);
    try {
      const res = await adminApi.recordInvoicePayment(paymentInvoice.invoice_id, {
        payment_amount: Number(payForm.payment_amount),
        payment_method: payForm.payment_method,
        transaction_reference: payForm.transaction_reference || null,
        received_by: user?.account_id || null,
        notes: payForm.notes || null
      });
      toast.success(
        `Payment recorded. Remaining balance: ${formatCurrency(res.remaining_balance)}`
      );
      await Promise.all([openPayments({ ...paymentInvoice, payment_status: res.payment_status }), loadData()]);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setRecordingPayment(false);
    }
  };

  const totalPaidForSelected = payments.reduce((sum, p) => sum + Number(p.payment_amount || 0), 0);
  const selectedInvoiceTotal = paymentInvoice
    ? Number(paymentInvoice.amount || 0) + Number(paymentInvoice.tax || 0)
    : 0;
  const remainingBalance = Math.max(0, selectedInvoiceTotal - totalPaidForSelected);

  const columns = [
    {
      key: 'invoice_id',
      label: 'Invoice',
      render: (r) => <span className="font-mono text-xs font-semibold">INV-{r.invoice_id}</span>
    },
    {
      key: 'deal_id',
      label: 'Deal / Milestone',
      render: (r) => (
        <div>
          <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
            Deal #{r.deal_id}
          </p>
          <p className="text-[11px] text-zinc-500">
            {r.milestone_id ? `Milestone #${r.milestone_id}` : 'General Deal Invoice'}
          </p>
        </div>
      )
    },
    {
      key: 'amount',
      label: 'Amount + Tax',
      render: (r) => {
        const total = Number(r.amount || 0) + Number(r.tax || 0);
        return (
          <div>
            <p className="font-bold tabular-nums text-zinc-900 dark:text-white">
              {formatCurrency(total)}
            </p>
            <p className="text-[11px] tabular-nums text-zinc-500">
              Base {formatCurrency(r.amount)} + Tax {formatCurrency(r.tax)}
            </p>
          </div>
        );
      }
    },
    {
      key: 'payment_method',
      label: 'Method',
      render: (r) => <span className="text-xs">{r.payment_method || '—'}</span>
    },
    {
      key: 'due_date',
      label: 'Due Date',
      render: (r) => <span className="text-xs">{formatDate(r.due_date)}</span>
    },
    {
      key: 'payment_status',
      label: 'Status',
      render: (r) => <StatusBadge value={r.payment_status} />
    },
    {
      key: 'actions',
      label: '',
      sortable: false,
      render: (r) => (
        <div className="flex items-center justify-end gap-1">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              openPayments(r);
            }}
            className="btn-secondary px-2.5 py-1.5 text-xs"
            title="Payments & History"
          >
            <CreditCard className="h-3.5 w-3.5" />
            Payments
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              openEdit(r);
            }}
            className="btn-ghost p-2"
            title="Edit invoice"
          >
            <Pencil className="h-4 w-4" />
          </button>
        </div>
      )
    }
  ];

  return (
    <AppShell
      title="Invoices & Payments"
      subtitle="Generate deal or milestone invoices, track tax, and reconcile partial or full client payments."
    >
      <DataTable
        data={invoices}
        columns={columns}
        loading={loading}
        searchPlaceholder="Search invoice ID, deal ID..."
        searchKeys={['invoice_id', 'deal_id', 'payment_method']}
        filters={[
          { key: 'payment_status', label: 'Statuses', options: PAYMENT_STATUSES },
          { key: 'payment_method', label: 'Methods', options: PAYMENT_METHODS }
        ]}
        actions={
          <button type="button" onClick={openCreate} className="btn-primary">
            <Plus className="h-4 w-4" />
            Create Invoice
          </button>
        }
      />

      {/* Create/Edit Invoice Drawer */}
      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={editing ? `Edit INV-${editing.invoice_id}` : 'Create Invoice'}
        subtitle="Creates or updates an invoice in client_tbl_invoices."
        footer={
          <>
            <button type="button" onClick={() => setDrawerOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" form="invoice-form" disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Invoice'}
            </button>
          </>
        }
      >
        <form id="invoice-form" onSubmit={handleSave} className="space-y-4">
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
              Linked Milestone (Optional)
            </label>
            <select
              value={form.milestone_id}
              onChange={(e) => setForm({ ...form, milestone_id: e.target.value })}
              className="input-field"
            >
              <option value="">None (Full/General Invoice)</option>
              {milestones
                .filter((m) => !form.deal_id || String(m.deal_id) === String(form.deal_id))
                .map((m) => (
                  <option key={m.milestone_id} value={m.milestone_id}>
                    #{m.milestone_id} — {m.milestone_name}
                  </option>
                ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-zinc-600 dark:text-zinc-400">
                Amount *
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                required
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-zinc-600 dark:text-zinc-400">
                Tax
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.tax}
                onChange={(e) => setForm({ ...form, tax: e.target.value })}
                className="input-field"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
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
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-zinc-600 dark:text-zinc-400">
                Payment Method
              </label>
              <select
                value={form.payment_method}
                onChange={(e) => setForm({ ...form, payment_method: e.target.value })}
                className="input-field"
              >
                {PAYMENT_METHODS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-zinc-600 dark:text-zinc-400">
              Payment Status
            </label>
            <select
              value={form.payment_status}
              onChange={(e) => setForm({ ...form, payment_status: e.target.value })}
              className="input-field"
            >
              {PAYMENT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </form>
      </Drawer>

      {/* Payments Reconciliation Drawer */}
      <Drawer
        open={Boolean(paymentInvoice)}
        onClose={() => setPaymentInvoice(null)}
        title={paymentInvoice ? `Payments — INV-${paymentInvoice.invoice_id}` : 'Payments'}
        subtitle="Record settlements and audit historical payment transactions."
      >
        {paymentInvoice && (
          <div className="space-y-6">
            <div className="grid grid-cols-3 gap-3 rounded-xl border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-zinc-900/70">
              <div>
                <p className="text-[11px] text-zinc-500">Total Due</p>
                <p className="mt-1 text-sm font-bold tabular-nums">
                  {formatCurrency(selectedInvoiceTotal)}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-zinc-500">Paid</p>
                <p className="mt-1 text-sm font-bold tabular-nums text-emerald-500">
                  {formatCurrency(totalPaidForSelected)}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-zinc-500">Remaining</p>
                <p className="mt-1 text-sm font-bold tabular-nums text-amber-500">
                  {formatCurrency(remainingBalance)}
                </p>
              </div>
            </div>

            {remainingBalance > 0 && (
              <form
                onSubmit={handleRecordPayment}
                className="space-y-3 rounded-xl border border-zinc-200 p-4 dark:border-zinc-800"
              >
                <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                  Record New Payment
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-zinc-500">
                      Amount *
                    </label>
                    <input
                      type="number"
                      min="0.01"
                      max={remainingBalance}
                      step="0.01"
                      required
                      value={payForm.payment_amount}
                      onChange={(e) => setPayForm({ ...payForm, payment_amount: e.target.value })}
                      placeholder={String(remainingBalance)}
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-zinc-500">
                      Method *
                    </label>
                    <select
                      value={payForm.payment_method}
                      onChange={(e) => setPayForm({ ...payForm, payment_method: e.target.value })}
                      className="input-field"
                    >
                      {PAYMENT_METHODS.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-500">
                    Transaction Reference
                  </label>
                  <input
                    type="text"
                    value={payForm.transaction_reference}
                    onChange={(e) =>
                      setPayForm({ ...payForm, transaction_reference: e.target.value })
                    }
                    placeholder="TXN-984210"
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-500">Notes</label>
                  <input
                    type="text"
                    value={payForm.notes}
                    onChange={(e) => setPayForm({ ...payForm, notes: e.target.value })}
                    className="input-field"
                  />
                </div>
                <button
                  type="submit"
                  disabled={recordingPayment}
                  className="btn-primary w-full"
                >
                  {recordingPayment ? 'Recording...' : 'Record Payment'}
                </button>
              </form>
            )}

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                Payment History
              </h3>
              <div className="mt-3 divide-y divide-zinc-200 rounded-xl border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
                {loadingPayments ? (
                  <p className="p-4 text-center text-xs text-zinc-400">Loading history...</p>
                ) : payments.length === 0 ? (
                  <p className="p-4 text-center text-xs text-zinc-500">
                    No payments recorded for this invoice yet.
                  </p>
                ) : (
                  payments.map((p) => (
                    <div key={p.payment_id} className="flex items-center justify-between px-4 py-3 text-xs">
                      <div>
                        <p className="font-semibold text-zinc-900 dark:text-zinc-100">
                          {formatCurrency(p.payment_amount)} &bull; {p.payment_method}
                        </p>
                        <p className="text-zinc-500">
                          {p.transaction_reference || 'No ref'} &bull; {formatDateTime(p.payment_date)}
                        </p>
                      </div>
                      <span className="font-mono text-[11px] text-zinc-400">#{p.payment_id}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </Drawer>
    </AppShell>
  );
}
