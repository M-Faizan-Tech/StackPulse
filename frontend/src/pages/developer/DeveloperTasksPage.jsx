import React, { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { AppShell } from '../../components/layout/AppShell';
import { DataTable } from '../../components/ui/DataTable';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { developerApi, getErrorMessage } from '../../services/api';
import { formatDate } from '../../utils/formatters';

export function DeveloperTasksPage() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadTasks = async () => {
    setLoading(true);
    try {
      const res = await developerApi.getTasks();
      setTasks(res.tasks || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTasks();
  }, []);

  const handleStatusChange = async (taskId, nextStatus) => {
    try {
      await developerApi.updateTaskStatus(taskId, nextStatus);
      toast.success(`Task #${taskId} updated to ${nextStatus}.`);
      loadTasks();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <AppShell
      title="My Sprint Tasks"
      subtitle="Update your assigned task status across Pending, In Progress, and Completed."
    >
      <DataTable
        data={tasks}
        loading={loading}
        searchPlaceholder="Search task title or project..."
        searchKeys={['task_title', 'requirement_title']}
        filters={[
          { key: 'priority', label: 'Priorities', options: ['Low', 'Medium', 'High', 'Urgent'] },
          { key: 'task_status', label: 'Statuses', options: ['Pending', 'In Progress', 'Completed'] }
        ]}
        columns={[
          { key: 'task_id', label: 'ID', render: (r) => <span className="font-mono text-xs">#{r.task_id}</span> },
          {
            key: 'task_title',
            label: 'Task',
            render: (r) => (
              <div>
                <p className="font-semibold text-zinc-900 dark:text-zinc-100">{r.task_title}</p>
                <p className="text-xs text-zinc-500">{r.requirement_title || `Assignment #${r.assignment_id}`}</p>
              </div>
            )
          },
          { key: 'priority', label: 'Priority', render: (r) => <StatusBadge value={r.priority} /> },
          { key: 'due_date', label: 'Due Date', render: (r) => formatDate(r.due_date) },
          { key: 'task_status', label: 'Status', render: (r) => <StatusBadge value={r.task_status} /> },
          {
            key: 'actions',
            label: 'Update Status',
            sortable: false,
            render: (r) => (
              <select
                value={r.task_status}
                onChange={(e) => handleStatusChange(r.task_id, e.target.value)}
                className="input-field w-auto py-1.5 text-xs"
              >
                <option value="Pending">Pending</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
              </select>
            )
          }
        ]}
      />
    </AppShell>
  );
}
