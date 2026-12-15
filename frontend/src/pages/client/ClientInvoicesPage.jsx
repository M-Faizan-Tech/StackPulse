import React, { useEffect, useState } from 'react';
import { Receipt } from 'lucide-react';
import { toast } from 'sonner';
import { AppShell } from '../../components/layout/AppShell';
import { DataTable } from '../../components/ui/DataTable';
import { Drawer } from '../../components/ui/Drawer';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { clientApi, getErrorMessage } from '../../services/api';
import { formatCurrency, formatDate, formatDateTime } from '../../utils/formatters';

export function ClientInvoicesPage() {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [payments, setPayments] = useState([]);
  const [loadingPayments, setLoadingPayments] = useState(false);

  useEffect(() => {
    let active = true;
    clientApi
      .getInvoices()
      .then((res) => {
        if (active) setInvoices(res.invoices || []);
      })
      .catch((err) => toast.error(getErrorMessage(err)))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const openHistory = async (inv) => {
    setSelected(inv);
    setLoadingPayments(true);
    try {
      const res = await clientApi.getInvoicePayments(inv.invoice_id);
      setPayments(res.payments || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoadingPayments(false);
    }
  };

  return (
    <AppShell
      title="Invoices & Payment History"
      subtitle="Review issued invoices, tax breakdowns, and verified transaction receipts."
    >
      <DataTable
        data={invoices}
        loading={loading}
        searchPlaceholder="Search invoice ID or deal ID..."
        searchKeys={['invoice_id', 'deal_id', 'payment_method']}
        filters={[{ key: 'payment_status', label: 'Statuses', options: ['Unpaid', 'Paid', 'Overdue'] }]}
        columns={[
          { key: 'invoice_id', label: 'Invoice', render: (r) => <span className="font-mono text-xs font-semibold">INV-{r.invoice_id}</span> },
          { key: 'deal_id', label: 'Deal', render: (r) => `Deal #${r.deal_id}` },
          {
            key: 'amount',
            label: 'Total (incl. Tax)',
            render: (r) => (
              <div>
                <p className="font-bold tabular-nums">{formatCurrency(Number(r.amount || 0) + Number(r.tax || 0))}</p>
                <p className="text-[11px] text-zinc-500">Tax: {formatCurrency(r.tax)}</p>
              </div>
            )
          },
          { key: 'due_date', label: 'Due Date', render: (r) => formatDate(r.due_date) },
          { key: 'payment_method', label: 'Method', render: (r) => r.payment_method || '—' },
          { key: 'payment_status', label: 'Status', render: (r) => <StatusBadge value={r.payment_status} /> },
          {
            key: 'actions',
            label: '',
            sortable: false,
            render: (r) => (
              <button type="button" onClick={() => openHistory(r)} className="btn-secondary px-2.5 py-1.5 text-xs">
                <Receipt className="h-3.5 w-3.5" /> History
              </button>
            )
          }
        ]}
      />

      <Drawer
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `Payment History — INV-${selected.invoice_id}` : 'Payment History'}
        subtitle="Transactions recorded against this invoice."
      >
        {selected && (
          <div className="space-y-4">
            <div className="rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
              <div className="flex items-center justify-between">
                <span className="text-xs text-zinc-500">Invoice Total</span>
                <span className="text-base font-bold tabular-nums">
                  {formatCurrency(Number(selected.amount || 0) + Number(selected.tax || 0))}
                </span>
              </div>
              <div className="mt-2 flex items-center justify-between">
                <span className="text-xs text-zinc-500">Status</span>
                <StatusBadge value={selected.payment_status} />
              </div>
            </div>

            <div className="divide-y divide-zinc-200 rounded-xl border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
              {loadingPayments ? (
                <p className="p-4 text-center text-xs text-zinc-400">Loading payments...</p>
              ) : payments.length === 0 ? (
                <p className="p-4 text-center text-xs text-zinc-500">No payments recorded yet.</p>
              ) : (
                payments.map((p) => (
                  <div key={p.payment_id} className="flex items-center justify-between p-4 text-xs">
                    <div>
                      <p className="font-semibold text-zinc-900 dark:text-zinc-100">
                        {formatCurrency(p.payment_amount)} &bull; {p.payment_method}
                      </p>
                      <p className="text-zinc-500">
                        {p.transaction_reference || 'No reference'} &bull; {formatDateTime(p.payment_date)}
                      </p>
                    </div>
                    <span className="font-mono text-zinc-400">#{p.payment_id}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </Drawer>
    </AppShell>
  );
}
