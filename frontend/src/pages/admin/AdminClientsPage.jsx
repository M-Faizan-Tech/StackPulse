import React, { useEffect, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { AppShell } from '../../components/layout/AppShell';
import { DataTable } from '../../components/ui/DataTable';
import { Drawer } from '../../components/ui/Drawer';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { adminApi, getErrorMessage } from '../../services/api';
import { formatDate } from '../../utils/formatters';

const CLIENT_TYPES = ['Startup', 'SMB', 'Enterprise', 'Individual'];
const CLIENT_STATUSES = ['Active', 'Inactive', 'Lead'];

const EMPTY_FORM = {
  company_name: '',
  contact_person: '',
  email: '',
  phone: '',
  address: '',
  country: '',
  client_type: 'Startup',
  status: 'Active'
};

export function AdminClientsPage() {
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadClients = async () => {
    setLoading(true);
    try {
      const res = await adminApi.getClients();
      setClients(res.clients || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadClients();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setDrawerOpen(true);
  };

  const openEdit = (client) => {
    setEditing(client);
    setForm({
      company_name: client.company_name || '',
      contact_person: client.contact_person || '',
      email: client.email || '',
      phone: client.phone || '',
      address: client.address || '',
      country: client.country || '',
      client_type: client.client_type || 'Startup',
      status: client.status || 'Active'
    });
    setDrawerOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await adminApi.updateClient(editing.client_id, form);
        toast.success('Client updated successfully.');
      } else {
        await adminApi.createClient(form);
        toast.success('Client created successfully.');
      }
      setDrawerOpen(false);
      loadClients();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminApi.deleteClient(deleteTarget.client_id);
      toast.success('Client deleted successfully.');
      setDeleteTarget(null);
      loadClients();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    {
      key: 'client_id',
      label: 'ID',
      render: (r) => <span className="font-mono text-xs text-zinc-500">#{r.client_id}</span>
    },
    {
      key: 'company_name',
      label: 'Company',
      render: (r) => (
        <div>
          <p className="font-semibold text-zinc-900 dark:text-zinc-100">{r.company_name}</p>
          <p className="text-xs text-zinc-500">{r.contact_person}</p>
        </div>
      )
    },
    {
      key: 'email',
      label: 'Contact',
      render: (r) => (
        <div>
          <p className="text-xs font-medium">{r.email}</p>
          <p className="text-[11px] text-zinc-500">{r.phone || 'No phone'}</p>
        </div>
      )
    },
    { key: 'country', label: 'Country' },
    {
      key: 'client_type',
      label: 'Segment',
      render: (r) => (
        <span className="rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-0.5 text-xs font-medium dark:border-zinc-800 dark:bg-zinc-900">
          {r.client_type}
        </span>
      )
    },
    {
      key: 'status',
      label: 'Status',
      render: (r) => <StatusBadge value={r.status} />
    },
    {
      key: 'created_at',
      label: 'Onboarded',
      render: (r) => <span className="text-xs text-zinc-500">{formatDate(r.created_at)}</span>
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
              openEdit(r);
            }}
            className="btn-ghost p-2"
            title="Edit client"
          >
            <Pencil className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setDeleteTarget(r);
            }}
            className="btn-ghost p-2 text-rose-500 hover:bg-rose-500/10 hover:text-rose-500"
            title="Delete client"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      )
    }
  ];

  return (
    <AppShell
      title="Clients & Onboarding"
      subtitle="Manage client organizations, contact persons, segment tiers, and account statuses."
    >
      <DataTable
        data={clients}
        columns={columns}
        loading={loading}
        searchPlaceholder="Search company, contact, email, country..."
        searchKeys={['company_name', 'contact_person', 'email', 'country']}
        filters={[
          { key: 'client_type', label: 'Segments', options: CLIENT_TYPES },
          { key: 'status', label: 'Statuses', options: CLIENT_STATUSES }
        ]}
        actions={
          <button type="button" onClick={openCreate} className="btn-primary">
            <Plus className="h-4 w-4" />
            Add Client
          </button>
        }
      />

      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={editing ? `Edit ${editing.company_name}` : 'Add New Client'}
        subtitle="Creates or updates a record in client_tbl_clients."
        footer={
          <>
            <button type="button" onClick={() => setDrawerOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" form="client-form" disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Client'}
            </button>
          </>
        }
      >
        <form id="client-form" onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-zinc-600 dark:text-zinc-400">
              Company Name *
            </label>
            <input
              type="text"
              required
              value={form.company_name}
              onChange={(e) => setForm({ ...form, company_name: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-zinc-600 dark:text-zinc-400">
              Contact Person *
            </label>
            <input
              type="text"
              required
              value={form.contact_person}
              onChange={(e) => setForm({ ...form, contact_person: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-zinc-600 dark:text-zinc-400">
              Email *
            </label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="input-field"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-zinc-600 dark:text-zinc-400">
                Segment *
              </label>
              <select
                value={form.client_type}
                onChange={(e) => setForm({ ...form, client_type: e.target.value })}
                className="input-field"
              >
                {CLIENT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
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
                {CLIENT_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-zinc-600 dark:text-zinc-400">
                Phone
              </label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-zinc-600 dark:text-zinc-400">
                Country
              </label>
              <input
                type="text"
                value={form.country}
                onChange={(e) => setForm({ ...form, country: e.target.value })}
                className="input-field"
              />
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-zinc-600 dark:text-zinc-400">
              Address
            </label>
            <input
              type="text"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="input-field"
            />
          </div>
        </form>
      </Drawer>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete ${deleteTarget?.company_name}?`}
        description="This removes the client record permanently. Clients with linked deals or requirements may be blocked by foreign key constraints."
        confirmLabel="Delete Client"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </AppShell>
  );
}
