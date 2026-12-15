import React, { useEffect, useState } from 'react';
import { Shield, Terminal } from 'lucide-react';
import { toast } from 'sonner';
import { AppShell } from '../../components/layout/AppShell';
import { DataTable } from '../../components/ui/DataTable';
import { Drawer } from '../../components/ui/Drawer';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { adminApi, getErrorMessage } from '../../services/api';
import { formatDateTime } from '../../utils/formatters';

export function AdminSystemPage() {
  const [tab, setTab] = useState('accounts');
  const [accounts, setAccounts] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedLog, setSelectedLog] = useState(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [accRes, logRes] = await Promise.all([adminApi.getAccounts(), adminApi.getAuditLogs()]);
      setAccounts(accRes.accounts || []);
      setLogs(logRes.logs || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAccountStatus = async (accountId, account_status) => {
    try {
      await adminApi.updateAccountStatus(accountId, account_status);
      toast.success(`Account #${accountId} set to ${account_status}.`);
      loadData();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <AppShell
      title="User Accounts & Audit Logs"
      subtitle="Control portal access statuses and inspect system-wide operational audit trails."
    >
      <div className="mb-5 flex gap-2">
        <button
          type="button"
          onClick={() => setTab('accounts')}
          className={tab === 'accounts' ? 'btn-primary' : 'btn-secondary'}
        >
          <Shield className="h-4 w-4" /> User Accounts
        </button>
        <button
          type="button"
          onClick={() => setTab('logs')}
          className={tab === 'logs' ? 'btn-primary' : 'btn-secondary'}
        >
          <Terminal className="h-4 w-4" /> System Audit Logs
        </button>
      </div>

      {tab === 'accounts' ? (
        <DataTable
          data={accounts}
          loading={loading}
          searchPlaceholder="Search email or role..."
          searchKeys={['email', 'role', 'account_id']}
          filters={[
            { key: 'role', label: 'Roles', options: ['Admin', 'Client', 'Developer'] },
            { key: 'account_status', label: 'Statuses', options: ['Active', 'Inactive', 'Suspended'] }
          ]}
          columns={[
            { key: 'account_id', label: 'ID', render: (r) => <span className="font-mono text-xs">#{r.account_id}</span> },
            { key: 'email', label: 'Email', render: (r) => <span className="font-semibold">{r.email}</span> },
            { key: 'role', label: 'Role', render: (r) => <StatusBadge value={r.role} /> },
            {
              key: 'linked',
              label: 'Linked Entity',
              sortable: false,
              render: (r) => (
                <span className="text-xs text-zinc-500">
                  {r.client_id ? `Client #${r.client_id}` : r.developer_id ? `Developer #${r.developer_id}` : 'System Admin'}
                </span>
              )
            },
            { key: 'account_status', label: 'Status', render: (r) => <StatusBadge value={r.account_status} /> },
            {
              key: 'actions',
              label: 'Change Status',
              sortable: false,
              render: (r) => (
                <select
                  value={r.account_status}
                  onChange={(e) => handleAccountStatus(r.account_id, e.target.value)}
                  className="input-field w-auto py-1.5 text-xs"
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                  <option value="Suspended">Suspended</option>
                </select>
              )
            }
          ]}
        />
      ) : (
        <DataTable
          data={logs}
          loading={loading}
          searchPlaceholder="Search action, table, description..."
          searchKeys={['action_type', 'table_name', 'description', 'ip_address']}
          onRowClick={(row) => setSelectedLog(row)}
          columns={[
            { key: 'log_id', label: 'Log ID', render: (r) => <span className="font-mono text-xs">#{r.log_id}</span> },
            {
              key: 'action_type',
              label: 'Action',
              render: (r) => (
                <span className="rounded bg-zinc-100 px-2 py-0.5 font-mono text-xs font-semibold dark:bg-zinc-800">
                  {r.action_type || 'ACTION'}
                </span>
              )
            },
            { key: 'table_name', label: 'Table' },
            { key: 'record_id', label: 'Record #' },
            {
              key: 'description',
              label: 'Description',
              render: (r) => <p className="max-w-md truncate text-xs">{r.description || '—'}</p>
            },
            { key: 'created_at', label: 'Timestamp', render: (r) => <span className="text-xs">{formatDateTime(r.created_at)}</span> }
          ]}
        />
      )}

      <Drawer
        open={Boolean(selectedLog)}
        onClose={() => setSelectedLog(null)}
        title={`Audit Log #${selectedLog?.log_id}`}
        subtitle="Immutable record from system_audit_logs"
      >
        {selectedLog && (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-3 rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
              <div>
                <p className="text-xs text-zinc-500">Action Type</p>
                <p className="mt-1 font-mono font-semibold">{selectedLog.action_type}</p>
              </div>
              <div>
                <p className="text-xs text-zinc-500">Account ID</p>
                <p className="mt-1 font-mono font-semibold">#{selectedLog.account_id ?? 'N/A'}</p>
              </div>
              <div>
                <p className="text-xs text-zinc-500">Table / Record</p>
                <p className="mt-1 font-mono text-xs">
                  {selectedLog.table_name} #{selectedLog.record_id}
                </p>
              </div>
              <div>
                <p className="text-xs text-zinc-500">IP Address</p>
                <p className="mt-1 font-mono text-xs">{selectedLog.ip_address || '—'}</p>
              </div>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Description</p>
              <p className="mt-2 leading-relaxed text-zinc-700 dark:text-zinc-300">
                {selectedLog.description || 'No description'}
              </p>
            </div>
            <p className="text-xs text-zinc-400">Logged at {formatDateTime(selectedLog.created_at)}</p>
          </div>
        )}
      </Drawer>
    </AppShell>
  );
}
