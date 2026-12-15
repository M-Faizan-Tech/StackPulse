import React, { useEffect, useState } from 'react';
import {
  Award,
  Briefcase,
  Building,
  CalendarCheck,
  CheckSquare,
  Pencil,
  Plus,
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
              joining_date: ''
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
        const payload = { ...form, experience_years: Number(form.experience_years || 0) };
        if (editing) await adminApi.updateDeveloper(editing.developer_id, payload);
        else await adminApi.createDeveloper(payload);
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
      {/* Sub-navigation Tabs */}
      <div className="mb-5 flex flex-wrap gap-2">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={active ? 'btn-primary' : 'btn-secondary'}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          );
        })}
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
    </AppShell>
  );
}
