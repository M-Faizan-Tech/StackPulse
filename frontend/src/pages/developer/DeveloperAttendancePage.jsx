import React, { useEffect, useState } from 'react';
import { CalendarCheck } from 'lucide-react';
import { toast } from 'sonner';
import { AppShell } from '../../components/layout/AppShell';
import { DataTable } from '../../components/ui/DataTable';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { developerApi, getErrorMessage } from '../../services/api';
import { formatDate } from '../../utils/formatters';

export function DeveloperAttendancePage() {
  const [attendance, setAttendance] = useState([]);
  const [loading, setLoading] = useState(true);
  const [workDate, setWorkDate] = useState(new Date().toISOString().slice(0, 10));
  const [status, setStatus] = useState('Present');
  const [submitting, setSubmitting] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await developerApi.getAttendance();
      setAttendance(res.attendance || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleMark = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await developerApi.markAttendance({ work_date: workDate, status });
      toast.success('Attendance recorded for ' + workDate);
      loadData();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell
      title="Daily Attendance"
      subtitle="Mark your daily work status and review historical attendance logs."
    >
      <div className="surface-card mb-6 p-5">
        <form onSubmit={handleMark} className="flex flex-wrap items-end gap-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-zinc-500">Work Date</label>
            <input
              type="date"
              required
              value={workDate}
              onChange={(e) => setWorkDate(e.target.value)}
              className="input-field w-auto"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-zinc-500">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="input-field w-auto"
            >
              <option value="Present">Present</option>
              <option value="Half Day">Half Day</option>
              <option value="Leave">Leave</option>
              <option value="Absent">Absent</option>
            </select>
          </div>
          <button type="submit" disabled={submitting} className="btn-primary">
            <CalendarCheck className="h-4 w-4" />
            {submitting ? 'Submitting...' : 'Mark Attendance'}
          </button>
        </form>
      </div>

      <DataTable
        data={attendance}
        loading={loading}
        searchPlaceholder="Search date or status..."
        searchKeys={['work_date', 'status']}
        filters={[{ key: 'status', label: 'Statuses', options: ['Present', 'Absent', 'Leave', 'Half Day'] }]}
        columns={[
          { key: 'attendance_id', label: 'ID', render: (r) => <span className="font-mono text-xs">#{r.attendance_id}</span> },
          { key: 'work_date', label: 'Date', render: (r) => formatDate(r.work_date) },
          { key: 'status', label: 'Status', render: (r) => <StatusBadge value={r.status} /> }
        ]}
      />
    </AppShell>
  );
}
