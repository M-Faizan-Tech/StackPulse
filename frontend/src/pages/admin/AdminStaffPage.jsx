import React, { useEffect, useState } from 'react';
import {
  Award,
  Briefcase,
  Building,
  CalendarCheck,
  CheckSquare,
  Copy,
  KeyRound,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  Users,
  Wallet
} from 'lucide-react';
import { toast } from 'sonner';
import { AppShell } from '../../components/layout/AppShell';
import { DataTable } from '../../components/ui/DataTable';
import { Drawer } from '../../components/ui/Drawer';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { SwipeTabs } from '../../components/ui/MotionPrimitives';
import { adminApi, getErrorMessage } from '../../services/api';
import { formatCurrency, formatDate, toInputDate } from '../../utils/formatters';

const TABS = [
  { id: 'developers', label: 'Developers', icon: Users },
  { id: 'skills', label: 'Skills', icon: Award },
  { id: 'vendors', label: 'Vendors', icon: Building },
  { id: 'assignments', label: 'Assignments', icon: Briefcase },
  { id: 'tasks', label: 'Tasks', icon: CheckSquare },
  { id: 'attendance', label: 'Attendance', icon: CalendarCheck },
  { id: 'salaries', label: 'Salaries', icon: Wallet }
];

export function AdminStaffPage() {
  const [activeTab, setActiveTab] = useState('developers');
  const [loading, setLoading] = useState(true);

  const [developers, setDevelopers] = useState([]);
  const [skills, setSkills] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [salaries, setSalaries] = useState([]);
  const [requirements, setRequirements] = useState([]);

  const [drawer, setDrawer] = useState({ open: false, type: null, editing: null });
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [deleteDevTarget, setDeleteDevTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [provisionTarget, setProvisionTarget] = useState(null);
  const [provisionPassword, setProvisionPassword] = useState('');
  const [provisioning, setProvisioning] = useState(false);
  const [createdCreds, setCreatedCreds] = useState(null);

  const generatePassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%';
    let pwd = 'Dev@';
    for (let i = 0; i < 8; i++) {
      pwd += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return pwd;
  };

  const loadAll = async () => {
    setLoading(true);
    try {
      const [devs, sk, vnd, asg, tsk, att, sal, reqs] = await Promise.allSettled([
        adminApi.getDevelopers(),
        adminApi.getSkills(),
        adminApi.getVendors(),
        adminApi.getAssignments(),
        adminApi.getTasks(),
        adminApi.getAttendance(),
        adminApi.getSalaries(),
        adminApi.getRequirements()
      ]);
      if (devs.status === 'fulfilled') setDevelopers(devs.value.developers || []);
      if (sk.status === 'fulfilled') setSkills(sk.value.skills || []);
      if (vnd.status === 'fulfilled') setVendors(vnd.value.vendors || []);
      if (asg.status === 'fulfilled') setAssignments(asg.value.assignments || []);
      if (tsk.status === 'fulfilled') setTasks(tsk.value.tasks || []);
      if (att.status === 'fulfilled') setAttendance(att.value.attendance || []);
      if (sal.status === 'fulfilled') setSalaries(sal.value.salaries || []);
      if (reqs.status === 'fulfilled') setRequirements(reqs.value.requirements || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const openModal = (type, editing = null) => {
    setDrawer({ open: true, type, editing });
    if (type === 'developers') {
      setForm(
        editing
          ? {
              ...editing,
              joining_date: toInputDate(editing.joining_date)
            }
          : {
              full_name: '',
              email: '',
              phone: '',
              designation: '',
              experience_years: 0,
              availability_status: 'Free',
              joining_date: '',
              createLogin: true,
              password: ''
            }
      );
    } else if (type === 'skills') {
      setForm({ developer_id: '', skill_name: '', proficiency_level: 'Intermediate' });
    } else if (type === 'vendors') {
      setForm(
        editing || {
          agency_name: '',
          contact_person: '',
          email: '',
          hourly_rate: '',
          specialization: ''
        }
      );
    } else if (type === 'assignments') {
      setForm(
        editing
          ? { ...editing, assigned_date: toInputDate(editing.assigned_date) }
          : {
              requirement_id: '',
              developer_id: '',
              vendor_id: '',
              assigned_date: '',
              role_in_project: '',
              assignment_status: 'Active'
            }
      );
    } else if (type === 'tasks') {
      setForm(
        editing
          ? {
              ...editing,
              start_date: toInputDate(editing.start_date),
              due_date: toInputDate(editing.due_date)
            }
          : {
              assignment_id: '',
              task_title: '',
              task_description: '',
              priority: 'Medium',
              task_status: 'Pending',
              start_date: '',
              due_date: ''
            }
      );
    } else if (type === 'attendance') {
      setForm(
        editing
          ? { ...editing, work_date: toInputDate(editing.work_date) }
          : { developer_id: '', work_date: new Date().toISOString().slice(0, 10), status: 'Present' }
      );
    } else if (type === 'salaries') {
      setForm({
        developer_id: '',
        base_salary: '',
        bonus: '0',
        deductions: '0',
        payment_date: '',
        payment_status: 'Pending'
      });
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { type, editing } = drawer;
      if (type === 'developers') {
        const { createLogin, password, ...devFields } = form;
        const payload = { ...devFields, experience_years: Number(devFields.experience_years || 0) };
        if (editing) {
          await adminApi.updateDeveloper(editing.developer_id, payload);
        } else {
          if (createLogin) {
            if (!password || String(password).length < 8) {
              toast.error('Developer password must be at least 8 characters.');
              setSaving(false);
              return;
            }
            payload.password = password;
          }
          const res = await adminApi.createDeveloper(payload);
          if (createLogin && res.account_id) {
            setCreatedCreds({
              full_name: devFields.full_name,
              email: devFields.email.trim().toLowerCase(),
              password
            });
          }
        }
      } else if (type === 'skills') {
        await adminApi.createSkill({ ...form, developer_id: Number(form.developer_id) });
      } else if (type === 'vendors') {
        const payload = {
          ...form,
          hourly_rate: form.hourly_rate !== '' ? Number(form.hourly_rate) : null
        };
        if (editing) await adminApi.updateVendor(editing.vendor_id, payload);
        else await adminApi.createVendor(payload);
      } else if (type === 'assignments') {
        const payload = {
          requirement_id: Number(form.requirement_id),
          developer_id: form.developer_id ? Number(form.developer_id) : null,
          vendor_id: form.vendor_id ? Number(form.vendor_id) : null,
          assigned_date: form.assigned_date || null,
          role_in_project: form.role_in_project || null,
          assignment_status: form.assignment_status || 'Active'
        };
        if (editing) await adminApi.updateAssignment(editing.assignment_id, payload);
        else await adminApi.createAssignment(payload);
      } else if (type === 'tasks') {
        const payload = {
          assignment_id: Number(form.assignment_id),
          task_title: form.task_title,
          task_description: form.task_description || null,
          priority: form.priority,
          task_status: form.task_status,
          start_date: form.start_date || null,
          due_date: form.due_date || null
        };
        if (editing) await adminApi.updateTask(editing.task_id, payload);
        else await adminApi.createTask(payload);
      } else if (type === 'attendance') {
        const payload = {
          developer_id: Number(form.developer_id),
          work_date: form.work_date,
          status: form.status
        };
        if (editing) await adminApi.updateAttendance(editing.attendance_id, payload);
        else await adminApi.createAttendance(payload);
      } else if (type === 'salaries') {
        await adminApi.createSalary({
          developer_id: Number(form.developer_id),
          base_salary: Number(form.base_salary),
          bonus: Number(form.bonus || 0),
          deductions: Number(form.deductions || 0),
          payment_date: form.payment_date || null,
          payment_status: form.payment_status
        });
      }

      toast.success('Record saved successfully.');
      setDrawer({ open: false, type: null, editing: null });
      loadAll();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteDev = async () => {
    if (!deleteDevTarget) return;
    setDeleting(true);
    try {
      await adminApi.deleteDeveloper(deleteDevTarget.developer_id);
      toast.success('Developer deleted.');
      setDeleteDevTarget(null);
      loadAll();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const handleProvisionAccount = async (e) => {
    e.preventDefault();
    if (!provisionTarget) return;
    if (!provisionPassword || provisionPassword.length < 8) {
      toast.error('Password must be at least 8 characters.');
      return;
    }
    setProvisioning(true);
    try {
      await adminApi.provisionDeveloperAccount(provisionTarget.developer_id, {
        password: provisionPassword
      });
      toast.success('Developer portal account provisioned.');
      setCreatedCreds({
        full_name: provisionTarget.full_name,
        email: provisionTarget.email.trim().toLowerCase(),
        password: provisionPassword
      });
      setProvisionTarget(null);
      setProvisionPassword('');
      loadAll();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setProvisioning(false);
    }
  };

  const handleCopyCreds = async () => {
    if (!createdCreds) return;
    const text = `StackPulse Developer Login\nEmail: ${createdCreds.email}\nPassword: ${createdCreds.password}\nLogin URL: ${window.location.origin}/login`;
    try {
      await navigator.clipboard.writeText(text);
      toast.success('Credentials copied to clipboard.');
    } catch {
      toast.error('Could not copy automatically. Please copy manually.');
    }
  };

  const handleToggleSalary = async (sal) => {
    const nextStatus = sal.payment_status === 'Processed' ? 'Pending' : 'Processed';
    try {
      await adminApi.updateSalaryStatus(sal.salary_id, nextStatus);
      toast.success(`Salary #${sal.salary_id} marked ${nextStatus}.`);
      loadAll();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <AppShell
      title="Staff, Vendors & Delivery Hub"
      subtitle="Unified management for developers, skills matrix, external vendors, assignments, tasks, attendance, and payroll."
    >
      {/* Sub-navigation Tabs (#16 Bouncy Icons + #19 Swipe Tabs) */}
      <div className="mb-5">
        <SwipeTabs
          tabs={TABS}
          activeTab={activeTab}
          onChange={setActiveTab}
          layoutId="staff-hub-tab-pill"
        />
      </div>

      {/* Tab Content */}
      {activeTab === 'developers' && (
        <DataTable
          data={developers}
          loading={loading}
          searchPlaceholder="Search developer, designation, email..."
          searchKeys={['full_name', 'email', 'designation']}
          filters={[
            { key: 'availability_status', label: 'Availability', options: ['Free', 'Busy', 'On Leave'] }
          ]}
          actions={
            <button type="button" onClick={() => openModal('developers')} className="btn-primary">
              <Plus className="h-4 w-4" /> Add Developer
            </button>
          }
          columns={[
            {
              key: 'developer_id',
              label: 'ID',
              render: (r) => <span className="font-mono text-xs text-zinc-500">#{r.developer_id}</span>
            },
            {
              key: 'full_name',
              label: 'Developer',
              render: (r) => (
                <div>
                  <p className="font-semibold text-zinc-900 dark:text-zinc-100">{r.full_name}</p>
                  <p className="text-xs text-zinc-500">{r.email}</p>
                </div>
              )
            },
            { key: 'designation', label: 'Designation' },
            {
              key: 'experience_years',
              label: 'Experience',
              render: (r) => <span className="tabular-nums">{r.experience_years ?? 0} yrs</span>
            },
            {
              key: 'availability_status',
              label: 'Availability',
              render: (r) => <StatusBadge value={r.availability_status} />
            },
            {
              key: 'account_status',
              label: 'Portal Login',
              render: (r) =>
                r.account_id ? (
                  <StatusBadge value={r.account_status || 'Active'} />
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setProvisionTarget(r);
                      setProvisionPassword(generatePassword());
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-1 text-xs font-medium text-indigo-600 transition-colors hover:bg-indigo-500/20 dark:text-indigo-400"
                  >
                    <KeyRound className="h-3.5 w-3.5" />
                    Create Login
                  </button>
                )
            },
            {
              key: 'joining_date',
              label: 'Joined',
              render: (r) => <span className="text-xs">{formatDate(r.joining_date)}</span>
            },
            {
              key: 'actions',
              label: '',
              sortable: false,
              render: (r) => (
                <div className="flex justify-end gap-1">
                  <button type="button" onClick={() => openModal('developers', r)} className="btn-ghost p-2">
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteDevTarget(r)}
                    className="btn-ghost p-2 text-rose-500 hover:bg-rose-500/10 hover:text-rose-500"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              )
            }
          ]}
        />
      )}

      {activeTab === 'skills' && (
        <DataTable
          data={skills}
          loading={loading}
          searchPlaceholder="Search skill or developer..."
          searchKeys={['skill_name', 'full_name']}
          filters={[
            { key: 'proficiency_level', label: 'Proficiency', options: ['Beginner', 'Intermediate', 'Expert'] }
          ]}
          actions={
            <button type="button" onClick={() => openModal('skills')} className="btn-primary">
              <Plus className="h-4 w-4" /> Add Skill
            </button>
          }
          columns={[
            { key: 'skill_id', label: 'ID', render: (r) => <span className="font-mono text-xs">#{r.skill_id}</span> },
            { key: 'full_name', label: 'Developer' },
            { key: 'skill_name', label: 'Skill', render: (r) => <span className="font-semibold">{r.skill_name}</span> },
            { key: 'proficiency_level', label: 'Proficiency', render: (r) => <StatusBadge value={r.proficiency_level} /> }
          ]}
        />
      )}

      {activeTab === 'vendors' && (
        <DataTable
          data={vendors}
          loading={loading}
          searchPlaceholder="Search agency, specialization..."
          searchKeys={['agency_name', 'contact_person', 'specialization']}
          actions={
            <button type="button" onClick={() => openModal('vendors')} className="btn-primary">
              <Plus className="h-4 w-4" /> Add Vendor
            </button>
          }
          columns={[
            { key: 'vendor_id', label: 'ID', render: (r) => <span className="font-mono text-xs">#{r.vendor_id}</span> },
            {
              key: 'agency_name',
              label: 'Agency',
              render: (r) => (
                <div>
                  <p className="font-semibold text-zinc-900 dark:text-zinc-100">{r.agency_name}</p>
                  <p className="text-xs text-zinc-500">{r.contact_person || '—'}</p>
                </div>
              )
            },
            { key: 'email', label: 'Email' },
            { key: 'specialization', label: 'Specialization' },
            {
              key: 'hourly_rate',
              label: 'Rate / Hr',
              render: (r) => <span className="font-semibold tabular-nums">{r.hourly_rate != null ? `${formatCurrency(r.hourly_rate)}/hr` : '—'}</span>
            },
            {
              key: 'actions',
              label: '',
              sortable: false,
              render: (r) => (
                <button type="button" onClick={() => openModal('vendors', r)} className="btn-ghost p-2">
                  <Pencil className="h-4 w-4" />
                </button>
              )
            }
          ]}
        />
      )}

      {activeTab === 'assignments' && (
        <DataTable
          data={assignments}
          loading={loading}
          searchPlaceholder="Search requirement, developer, vendor, role..."
          searchKeys={['requirement_title', 'full_name', 'agency_name', 'role_in_project']}
          filters={[
            { key: 'assignment_status', label: 'Statuses', options: ['Active', 'Completed', 'Reassigned'] }
          ]}
          actions={
            <button type="button" onClick={() => openModal('assignments')} className="btn-primary">
              <Plus className="h-4 w-4" /> New Assignment
            </button>
          }
          columns={[
            { key: 'assignment_id', label: 'ID', render: (r) => <span className="font-mono text-xs">#{r.assignment_id}</span> },
            { key: 'requirement_title', label: 'Requirement' },
            {
              key: 'full_name',
              label: 'Assignee',
              render: (r) => r.full_name || (r.agency_name ? `${r.agency_name} (Vendor)` : '—')
            },
            { key: 'role_in_project', label: 'Role' },
            { key: 'assigned_date', label: 'Assigned', render: (r) => formatDate(r.assigned_date) },
            { key: 'assignment_status', label: 'Status', render: (r) => <StatusBadge value={r.assignment_status} /> },
            {
              key: 'actions',
              label: '',
              sortable: false,
              render: (r) => (
                <button type="button" onClick={() => openModal('assignments', r)} className="btn-ghost p-2">
                  <Pencil className="h-4 w-4" />
                </button>
              )
            }
          ]}
        />
      )}

      {activeTab === 'tasks' && (
        <DataTable
          data={tasks}
          loading={loading}
          searchPlaceholder="Search task title or developer..."
          searchKeys={['task_title', 'full_name']}
          filters={[
            { key: 'priority', label: 'Priorities', options: ['Low', 'Medium', 'High', 'Urgent'] },
            { key: 'task_status', label: 'Statuses', options: ['Pending', 'In Progress', 'Completed'] }
          ]}
          actions={
            <button type="button" onClick={() => openModal('tasks')} className="btn-primary">
              <Plus className="h-4 w-4" /> Create Task
            </button>
          }
          columns={[
            { key: 'task_id', label: 'ID', render: (r) => <span className="font-mono text-xs">#{r.task_id}</span> },
            {
              key: 'task_title',
              label: 'Task',
              render: (r) => (
                <div>
                  <p className="font-semibold text-zinc-900 dark:text-zinc-100">{r.task_title}</p>
                  <p className="text-xs text-zinc-500">Assignment #{r.assignment_id} &bull; {r.full_name || 'Vendor'}</p>
                </div>
              )
            },
            { key: 'priority', label: 'Priority', render: (r) => <StatusBadge value={r.priority} /> },
            { key: 'task_status', label: 'Status', render: (r) => <StatusBadge value={r.task_status} /> },
            { key: 'due_date', label: 'Due', render: (r) => formatDate(r.due_date) },
            {
              key: 'actions',
              label: '',
              sortable: false,
              render: (r) => (
                <button type="button" onClick={() => openModal('tasks', r)} className="btn-ghost p-2">
                  <Pencil className="h-4 w-4" />
                </button>
              )
            }
          ]}
        />
      )}

      {activeTab === 'attendance' && (
        <DataTable
          data={attendance}
          loading={loading}
          searchPlaceholder="Search developer..."
          searchKeys={['full_name', 'work_date']}
          filters={[{ key: 'status', label: 'Statuses', options: ['Present', 'Absent', 'Leave', 'Half Day'] }]}
          actions={
            <button type="button" onClick={() => openModal('attendance')} className="btn-primary">
              <Plus className="h-4 w-4" /> Log Attendance
            </button>
          }
          columns={[
            { key: 'attendance_id', label: 'ID', render: (r) => <span className="font-mono text-xs">#{r.attendance_id}</span> },
            { key: 'full_name', label: 'Developer' },
            { key: 'work_date', label: 'Date', render: (r) => formatDate(r.work_date) },
            { key: 'status', label: 'Status', render: (r) => <StatusBadge value={r.status} /> },
            {
              key: 'actions',
              label: '',
              sortable: false,
              render: (r) => (
                <button type="button" onClick={() => openModal('attendance', r)} className="btn-ghost p-2">
                  <Pencil className="h-4 w-4" />
                </button>
              )
            }
          ]}
        />
      )}

      {activeTab === 'salaries' && (
        <DataTable
          data={salaries}
          loading={loading}
          searchPlaceholder="Search developer..."
          searchKeys={['full_name', 'salary_id']}
          filters={[{ key: 'payment_status', label: 'Statuses', options: ['Pending', 'Processed'] }]}
          actions={
            <button type="button" onClick={() => openModal('salaries')} className="btn-primary">
              <Plus className="h-4 w-4" /> Add Payroll Entry
            </button>
          }
          columns={[
            { key: 'salary_id', label: 'ID', render: (r) => <span className="font-mono text-xs">#{r.salary_id}</span> },
            { key: 'full_name', label: 'Developer' },
            { key: 'base_salary', label: 'Base', render: (r) => <span className="tabular-nums">{formatCurrency(r.base_salary)}</span> },
            { key: 'bonus', label: 'Bonus', render: (r) => <span className="tabular-nums text-emerald-500">+{formatCurrency(r.bonus)}</span> },
            { key: 'deductions', label: 'Deductions', render: (r) => <span className="tabular-nums text-rose-500">-{formatCurrency(r.deductions)}</span> },
            {
              key: 'net',
              label: 'Net Pay',
              sortable: false,
              render: (r) => (
                <span className="font-bold tabular-nums">
                  {formatCurrency(Number(r.base_salary || 0) + Number(r.bonus || 0) - Number(r.deductions || 0))}
                </span>
              )
            },
            { key: 'payment_date', label: 'Pay Date', render: (r) => formatDate(r.payment_date) },
            { key: 'payment_status', label: 'Status', render: (r) => <StatusBadge value={r.payment_status} /> },
            {
              key: 'actions',
              label: '',
              sortable: false,
              render: (r) => (
                <button
                  type="button"
                  onClick={() => handleToggleSalary(r)}
                  className="btn-secondary px-2.5 py-1 text-xs"
                >
                  {r.payment_status === 'Processed' ? 'Revert Pending' : 'Mark Processed'}
                </button>
              )
            }
          ]}
        />
      )}

      {/* Dynamic Create/Edit Drawer */}
      <Drawer
        open={drawer.open}
        onClose={() => setDrawer({ open: false, type: null, editing: null })}
        title={`${drawer.editing ? 'Edit' : 'New'} ${drawer.type ? drawer.type.slice(0, -1) : ''}`}
        footer={
          <>
            <button
              type="button"
              onClick={() => setDrawer({ open: false, type: null, editing: null })}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" form="staff-form" disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : 'Save Record'}
            </button>
          </>
        }
      >
        <form id="staff-form" onSubmit={handleSave} className="space-y-4">
          {drawer.type === 'developers' && (
            <>
              <input
                type="text"
                required
                placeholder="Full Name *"
                value={form.full_name || ''}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                className="input-field"
              />
              <input
                type="email"
                required
                placeholder="Email *"
                value={form.email || ''}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="input-field"
              />
              <input
                type="text"
                placeholder="Designation (e.g. Full Stack Developer)"
                value={form.designation || ''}
                onChange={(e) => setForm({ ...form, designation: e.target.value })}
                className="input-field"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="number"
                  min="0"
                  placeholder="Experience Years"
                  value={form.experience_years ?? 0}
                  onChange={(e) => setForm({ ...form, experience_years: e.target.value })}
                  className="input-field"
                />
                <select
                  value={form.availability_status || 'Free'}
                  onChange={(e) => setForm({ ...form, availability_status: e.target.value })}
                  className="input-field"
                >
                  <option value="Free">Free</option>
                  <option value="Busy">Busy</option>
                  <option value="On Leave">On Leave</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="Phone"
                  value={form.phone || ''}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="input-field"
                />
                <input
                  type="date"
                  value={form.joining_date || ''}
                  onChange={(e) => setForm({ ...form, joining_date: e.target.value })}
                  className="input-field"
                />
              </div>
              {!drawer.editing && (
                <div className="space-y-3 rounded-xl border border-zinc-200 bg-zinc-50/80 p-4 dark:border-zinc-800 dark:bg-zinc-900/60">
                  <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-zinc-800 dark:text-zinc-200">
                    <input
                      type="checkbox"
                      checked={Boolean(form.createLogin)}
                      onChange={(e) => setForm({ ...form, createLogin: e.target.checked })}
                      className="h-4 w-4 rounded border-zinc-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    Create Developer Portal Login Account
                  </label>
                  {form.createLogin && (
                    <div className="space-y-2">
                      <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400">
                        Initial Password (min 8 chars) *
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          required
                          minLength={8}
                          placeholder="e.g. Dev@2026!"
                          value={form.password || ''}
                          onChange={(e) => setForm({ ...form, password: e.target.value })}
                          className="input-field font-mono"
                        />
                        <button
                          type="button"
                          onClick={() => setForm({ ...form, password: generatePassword() })}
                          className="btn-secondary shrink-0 px-3"
                          title="Generate strong password"
                        >
                          <RefreshCw className="h-4 w-4" />
                        </button>
                      </div>
                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                        Share this email &amp; password with the developer so they can sign in at /login.
                      </p>
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          {drawer.type === 'skills' && (
            <>
              <select
                required
                value={form.developer_id || ''}
                onChange={(e) => setForm({ ...form, developer_id: e.target.value })}
                className="input-field"
              >
                <option value="">Select Developer *</option>
                {developers.map((d) => (
                  <option key={d.developer_id} value={d.developer_id}>
                    {d.full_name}
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                placeholder="Skill Name (e.g. React, Node.js, MySQL) *"
                value={form.skill_name || ''}
                onChange={(e) => setForm({ ...form, skill_name: e.target.value })}
                className="input-field"
              />
              <select
                value={form.proficiency_level || 'Intermediate'}
                onChange={(e) => setForm({ ...form, proficiency_level: e.target.value })}
                className="input-field"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Expert">Expert</option>
              </select>
            </>
          )}

          {drawer.type === 'vendors' && (
            <>
              <input
                type="text"
                required
                placeholder="Agency Name *"
                value={form.agency_name || ''}
                onChange={(e) => setForm({ ...form, agency_name: e.target.value })}
                className="input-field"
              />
              <input
                type="text"
                placeholder="Contact Person"
                value={form.contact_person || ''}
                onChange={(e) => setForm({ ...form, contact_person: e.target.value })}
                className="input-field"
              />
              <input
                type="email"
                placeholder="Email"
                value={form.email || ''}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="input-field"
              />
              <input
                type="number"
                min="0"
                step="0.01"
                placeholder="Hourly Rate ($)"
                value={form.hourly_rate ?? ''}
                onChange={(e) => setForm({ ...form, hourly_rate: e.target.value })}
                className="input-field"
              />
              <input
                type="text"
                placeholder="Specialization (e.g. AI/ML, Mobile Apps)"
                value={form.specialization || ''}
                onChange={(e) => setForm({ ...form, specialization: e.target.value })}
                className="input-field"
              />
            </>
          )}

          {drawer.type === 'assignments' && (
            <>
              {!drawer.editing && (
                <select
                  required
                  value={form.requirement_id || ''}
                  onChange={(e) => setForm({ ...form, requirement_id: e.target.value })}
                  className="input-field"
                >
                  <option value="">Select Requirement *</option>
                  {requirements.map((r) => (
                    <option key={r.requirement_id} value={r.requirement_id}>
                      #{r.requirement_id} — {r.title}
                    </option>
                  ))}
                </select>
              )}
              <select
                value={form.developer_id || ''}
                onChange={(e) => setForm({ ...form, developer_id: e.target.value })}
                className="input-field"
              >
                <option value="">Developer (optional if vendor assigned)</option>
                {developers.map((d) => (
                  <option key={d.developer_id} value={d.developer_id}>
                    {d.full_name}
                  </option>
                ))}
              </select>
              <select
                value={form.vendor_id || ''}
                onChange={(e) => setForm({ ...form, vendor_id: e.target.value })}
                className="input-field"
              >
                <option value="">Vendor Agency (optional if developer assigned)</option>
                {vendors.map((v) => (
                  <option key={v.vendor_id} value={v.vendor_id}>
                    {v.agency_name}
                  </option>
                ))}
              </select>
              <input
                type="text"
                placeholder="Role in Project (e.g. Lead Architect)"
                value={form.role_in_project || ''}
                onChange={(e) => setForm({ ...form, role_in_project: e.target.value })}
                className="input-field"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="date"
                  value={form.assigned_date || ''}
                  onChange={(e) => setForm({ ...form, assigned_date: e.target.value })}
                  className="input-field"
                />
                <select
                  value={form.assignment_status || 'Active'}
                  onChange={(e) => setForm({ ...form, assignment_status: e.target.value })}
                  className="input-field"
                >
                  <option value="Active">Active</option>
                  <option value="Completed">Completed</option>
                  <option value="Reassigned">Reassigned</option>
                </select>
              </div>
            </>
          )}

          {drawer.type === 'tasks' && (
            <>
              <select
                required
                value={form.assignment_id || ''}
                onChange={(e) => setForm({ ...form, assignment_id: e.target.value })}
                className="input-field"
              >
                <option value="">Select Assignment *</option>
                {assignments.map((a) => (
                  <option key={a.assignment_id} value={a.assignment_id}>
                    #{a.assignment_id} — {a.requirement_title} ({a.full_name || a.agency_name})
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                placeholder="Task Title *"
                value={form.task_title || ''}
                onChange={(e) => setForm({ ...form, task_title: e.target.value })}
                className="input-field"
              />
              <textarea
                rows={3}
                placeholder="Task Description"
                value={form.task_description || ''}
                onChange={(e) => setForm({ ...form, task_description: e.target.value })}
                className="input-field"
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={form.priority || 'Medium'}
                  onChange={(e) => setForm({ ...form, priority: e.target.value })}
                  className="input-field"
                >
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                  <option value="Urgent">Urgent</option>
                </select>
                <select
                  value={form.task_status || 'Pending'}
                  onChange={(e) => setForm({ ...form, task_status: e.target.value })}
                  className="input-field"
                >
                  <option value="Pending">Pending</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Completed">Completed</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="date"
                  value={form.start_date || ''}
                  onChange={(e) => setForm({ ...form, start_date: e.target.value })}
                  className="input-field"
                />
                <input
                  type="date"
                  value={form.due_date || ''}
                  onChange={(e) => setForm({ ...form, due_date: e.target.value })}
                  className="input-field"
                />
              </div>
            </>
          )}

          {drawer.type === 'attendance' && (
            <>
              <select
                required
                value={form.developer_id || ''}
                onChange={(e) => setForm({ ...form, developer_id: e.target.value })}
                className="input-field"
              >
                <option value="">Select Developer *</option>
                {developers.map((d) => (
                  <option key={d.developer_id} value={d.developer_id}>
                    {d.full_name}
                  </option>
                ))}
              </select>
              <input
                type="date"
                required
                value={form.work_date || ''}
                onChange={(e) => setForm({ ...form, work_date: e.target.value })}
                className="input-field"
              />
              <select
                value={form.status || 'Present'}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="input-field"
              >
                <option value="Present">Present</option>
                <option value="Absent">Absent</option>
                <option value="Leave">Leave</option>
                <option value="Half Day">Half Day</option>
              </select>
            </>
          )}

          {drawer.type === 'salaries' && (
            <>
              <select
                required
                value={form.developer_id || ''}
                onChange={(e) => setForm({ ...form, developer_id: e.target.value })}
                className="input-field"
              >
                <option value="">Select Developer *</option>
                {developers.map((d) => (
                  <option key={d.developer_id} value={d.developer_id}>
                    {d.full_name}
                  </option>
                ))}
              </select>
              <input
                type="number"
                min="0"
                step="0.01"
                required
                placeholder="Base Salary *"
                value={form.base_salary || ''}
                onChange={(e) => setForm({ ...form, base_salary: e.target.value })}
                className="input-field"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="Bonus"
                  value={form.bonus ?? 0}
                  onChange={(e) => setForm({ ...form, bonus: e.target.value })}
                  className="input-field"
                />
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="Deductions"
                  value={form.deductions ?? 0}
                  onChange={(e) => setForm({ ...form, deductions: e.target.value })}
                  className="input-field"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="date"
                  value={form.payment_date || ''}
                  onChange={(e) => setForm({ ...form, payment_date: e.target.value })}
                  className="input-field"
                />
                <select
                  value={form.payment_status || 'Pending'}
                  onChange={(e) => setForm({ ...form, payment_status: e.target.value })}
                  className="input-field"
                >
                  <option value="Pending">Pending</option>
                  <option value="Processed">Processed</option>
                </select>
              </div>
            </>
          )}
        </form>
      </Drawer>

      <ConfirmDialog
        open={Boolean(deleteDevTarget)}
        title={`Delete ${deleteDevTarget?.full_name}?`}
        description="Removes this developer from staff_tbl_developers. Developers with active assignments cannot be deleted."
        confirmLabel="Delete Developer"
        loading={deleting}
        onConfirm={handleDeleteDev}
        onCancel={() => setDeleteDevTarget(null)}
      />

      {/* Provision Login Drawer for Existing Developer */}
      <Drawer
        open={Boolean(provisionTarget)}
        onClose={() => {
          setProvisionTarget(null);
          setProvisionPassword('');
        }}
        title="Provision Developer Login"
        subtitle={
          provisionTarget
            ? `Create portal credentials for ${provisionTarget.full_name} (${provisionTarget.email})`
            : ''
        }
        footer={
          <>
            <button
              type="button"
              onClick={() => {
                setProvisionTarget(null);
                setProvisionPassword('');
              }}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="provision-dev-form"
              disabled={provisioning}
              className="btn-primary"
            >
              {provisioning ? 'Provisioning...' : 'Create Portal Account'}
            </button>
          </>
        }
      >
        <form id="provision-dev-form" onSubmit={handleProvisionAccount} className="space-y-4">
          <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3.5 text-xs dark:border-zinc-800 dark:bg-zinc-900/60">
            <p className="text-zinc-500">Login Email</p>
            <p className="mt-0.5 font-semibold text-zinc-900 dark:text-zinc-100">
              {provisionTarget?.email}
            </p>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-zinc-600 dark:text-zinc-400">
              Initial Password (min 8 chars) *
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                required
                minLength={8}
                value={provisionPassword}
                onChange={(e) => setProvisionPassword(e.target.value)}
                className="input-field font-mono"
              />
              <button
                type="button"
                onClick={() => setProvisionPassword(generatePassword())}
                className="btn-secondary shrink-0 px-3"
                title="Generate password"
              >
                <RefreshCw className="h-4 w-4" />
              </button>
            </div>
          </div>
        </form>
      </Drawer>

      {/* Created Credentials Handoff Drawer */}
      <Drawer
        open={Boolean(createdCreds)}
        onClose={() => setCreatedCreds(null)}
        title="Developer Credentials Ready"
        subtitle="Copy and share these credentials securely with the developer."
        footer={
          <>
            <button type="button" onClick={handleCopyCreds} className="btn-secondary">
              <Copy className="h-4 w-4" /> Copy Credentials
            </button>
            <button type="button" onClick={() => setCreatedCreds(null)} className="btn-primary">
              Done
            </button>
          </>
        }
      >
        {createdCreds && (
          <div className="space-y-4">
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs text-emerald-700 dark:text-emerald-300">
              Portal login account is now <strong>Active</strong> for{' '}
              <strong>{createdCreds.full_name}</strong>. They can sign in at{' '}
              <span className="font-mono">/login</span> and will be routed to the Developer Workspace.
            </div>
            <div className="space-y-3 rounded-xl border border-zinc-200 bg-zinc-50 p-4 font-mono text-sm dark:border-zinc-800 dark:bg-zinc-900">
              <div>
                <p className="font-sans text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                  Email
                </p>
                <p className="mt-0.5 text-zinc-900 dark:text-white">{createdCreds.email}</p>
              </div>
              <div>
                <p className="font-sans text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                  Password
                </p>
                <p className="mt-0.5 text-zinc-900 dark:text-white">{createdCreds.password}</p>
              </div>
            </div>
          </div>
        )}
      </Drawer>
    </AppShell>
  );
}
