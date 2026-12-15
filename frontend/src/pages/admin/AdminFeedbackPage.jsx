import React, { useEffect, useMemo, useState } from 'react';
import { LifeBuoy, MessageSquareHeart, Star } from 'lucide-react';
import { toast } from 'sonner';
import { AppShell } from '../../components/layout/AppShell';
import { KpiCard } from '../../components/ui/KpiCard';
import { DataTable } from '../../components/ui/DataTable';
import { adminApi, getErrorMessage } from '../../services/api';
import { formatDate } from '../../utils/formatters';

export function AdminFeedbackPage() {
  const [feedback, setFeedback] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    adminApi
      .getFeedback()
      .then((res) => {
        if (active) setFeedback(res.feedback || []);
      })
      .catch((err) => toast.error(getErrorMessage(err)))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const stats = useMemo(() => {
    if (!feedback.length) return { avg: '0.0', fiveStar: 0, tickets: 0 };
    const totalStars = feedback.reduce((s, f) => s + Number(f.rating_stars || 0), 0);
    const fiveStar = feedback.filter((f) => Number(f.rating_stars) === 5).length;
    const tickets = feedback.reduce((s, f) => s + Number(f.support_tickets_count || 0), 0);
    return {
      avg: (totalStars / feedback.length).toFixed(1),
      fiveStar,
      tickets
    };
  }, [feedback]);

  const columns = [
    {
      key: 'feedback_id',
      label: 'ID',
      render: (r) => <span className="font-mono text-xs text-zinc-500">#{r.feedback_id}</span>
    },
    {
      key: 'company_name',
      label: 'Client & Deal',
      render: (r) => (
        <div>
          <p className="font-semibold text-zinc-900 dark:text-zinc-100">{r.company_name}</p>
          <p className="text-xs text-zinc-500">Deal #{r.deal_id}</p>
        </div>
      )
    },
    {
      key: 'rating_stars',
      label: 'Rating',
      render: (r) => (
        <div className="flex items-center gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <Star
              key={n}
              className={`h-4 w-4 ${
                n <= Number(r.rating_stars)
                  ? 'fill-amber-400 text-amber-400'
                  : 'text-zinc-300 dark:text-zinc-700'
              }`}
            />
          ))}
          <span className="ml-1.5 text-xs font-semibold tabular-nums">{r.rating_stars}/5</span>
        </div>
      )
    },
    {
      key: 'review_comments',
      label: 'Comments',
      render: (r) => (
        <p className="max-w-md text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
          {r.review_comments || '—'}
        </p>
      )
    },
    {
      key: 'support_tickets_count',
      label: 'Support Tickets',
      render: (r) => <span className="font-semibold tabular-nums">{r.support_tickets_count ?? 0}</span>
    },
    {
      key: 'created_at',
      label: 'Submitted',
      render: (r) => <span className="text-xs">{formatDate(r.created_at)}</span>
    }
  ];

  return (
    <AppShell
      title="Client Feedback & CSAT"
      subtitle="Monitor post-deal client satisfaction scores, review commentary, and support ticket volume."
    >
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <KpiCard
          loading={loading}
          title="Average Rating"
          value={`${stats.avg} / 5.0`}
          subtitle={`Across ${feedback.length} reviews`}
          icon={Star}
          accent="amber"
        />
        <KpiCard
          loading={loading}
          title="5-Star Reviews"
          value={stats.fiveStar}
          subtitle="Highest client satisfaction tier"
          icon={MessageSquareHeart}
          accent="emerald"
        />
        <KpiCard
          loading={loading}
          title="Support Tickets"
          value={stats.tickets}
          subtitle="Logged across reviewed deals"
          icon={LifeBuoy}
          accent="indigo"
        />
      </div>

      <DataTable
        data={feedback}
        columns={columns}
        loading={loading}
        searchPlaceholder="Search company, comments, deal ID..."
        searchKeys={['company_name', 'review_comments', 'deal_id']}
        filters={[{ key: 'rating_stars', label: 'Ratings', options: ['5', '4', '3', '2', '1'] }]}
      />
    </AppShell>
  );
}
