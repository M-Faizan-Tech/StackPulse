import React, { useEffect, useState } from 'react';
import { Award, Briefcase, CheckCircle2, CheckSquare, Clock } from 'lucide-react';
import { toast } from 'sonner';
import { AppShell } from '../../components/layout/AppShell';
import { KpiCard } from '../../components/ui/KpiCard';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { developerApi, getErrorMessage } from '../../services/api';
import { formatDate, formatNumber } from '../../utils/formatters';

export function DeveloperOverviewPage() {
  const [loading, setLoading] = useState(true);
  const [dash, setDash] = useState(null);
  const [assignments, setAssignments] = useState([]);
  const [skills, setSkills] = useState([]);

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      developerApi.getDashboard(),
      developerApi.getAssignments(),
      developerApi.getSkills()
    ])
      .then(([dRes, aRes, sRes]) => {
        if (!active) return;
        if (dRes.status === 'fulfilled') setDash(dRes.value.dashboard);
        else toast.error(getErrorMessage(dRes.reason));

        if (aRes.status === 'fulfilled') setAssignments(aRes.value.assignments || []);
        if (sRes.status === 'fulfilled') setSkills(sRes.value.skills || []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <AppShell
      title="Developer Workspace"
      subtitle="Overview of your active project assignments, sprint tasks, and skill profile."
    >
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          loading={loading}
          title="Assignments"
          value={formatNumber(dash?.total_assignments)}
          subtitle="Project allocations"
          icon={Briefcase}
          accent="indigo"
        />
        <KpiCard
          loading={loading}
          title="Pending Tasks"
          value={formatNumber(dash?.pending_tasks)}
          subtitle={`of ${formatNumber(dash?.total_tasks)} total tasks`}
          icon={Clock}
          accent="amber"
        />
        <KpiCard
          loading={loading}
          title="In Progress"
          value={formatNumber(dash?.in_progress_tasks)}
          subtitle="Active sprint items"
          icon={CheckSquare}
          accent="sky"
        />
        <KpiCard
          loading={loading}
          title="Completed"
          value={formatNumber(dash?.completed_tasks)}
          subtitle="Delivered tasks"
          icon={CheckCircle2}
          accent="emerald"
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <div className="surface-card p-6 lg:col-span-8">
          <h2 className="text-base font-bold text-zinc-900 dark:text-white">
            My Project Assignments
          </h2>
          <div className="mt-4 divide-y divide-zinc-200/70 dark:divide-zinc-800/70">
            {loading ? (
              <p className="py-8 text-center text-xs text-zinc-400">Loading assignments...</p>
            ) : assignments.length === 0 ? (
              <p className="py-8 text-center text-xs text-zinc-500">No assignments yet.</p>
            ) : (
              assignments.map((a) => (
                <div key={a.assignment_id} className="flex items-start justify-between gap-4 py-4">
                  <div>
                    <p className="font-semibold text-zinc-900 dark:text-zinc-100">
                      {a.requirement_title || `Requirement #${a.requirement_id}`}
                    </p>
                    <p className="mt-0.5 text-xs text-zinc-500">
                      {a.company_name || 'Client'} &bull; Role: {a.role_in_project || 'Contributor'}{' '}
                      &bull; Assigned {formatDate(a.assigned_date)}
                    </p>
                  </div>
                  <StatusBadge value={a.assignment_status} />
                </div>
              ))
            )}
          </div>
        </div>

        <div className="surface-card p-6 lg:col-span-4">
          <div className="flex items-center gap-2">
            <Award className="h-4 w-4 text-indigo-500" />
            <h2 className="text-base font-bold text-zinc-900 dark:text-white">My Skills</h2>
          </div>
          <div className="mt-4 space-y-2.5">
            {loading ? (
              <p className="py-6 text-center text-xs text-zinc-400">Loading skills...</p>
            ) : skills.length === 0 ? (
              <p className="py-6 text-center text-xs text-zinc-500">No skills recorded.</p>
            ) : (
              skills.map((s) => (
                <div
                  key={s.skill_id}
                  className="flex items-center justify-between rounded-xl border border-zinc-200/70 px-3.5 py-2.5 dark:border-zinc-800/70"
                >
                  <span className="text-sm font-medium">{s.skill_name}</span>
                  <StatusBadge value={s.proficiency_level} />
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
