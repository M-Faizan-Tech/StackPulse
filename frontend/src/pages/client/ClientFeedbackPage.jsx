import React, { useEffect, useState } from 'react';
import { Plus, Star } from 'lucide-react';
import { toast } from 'sonner';
import { AppShell } from '../../components/layout/AppShell';
import { DataTable } from '../../components/ui/DataTable';
import { Drawer } from '../../components/ui/Drawer';
import { clientApi, getErrorMessage } from '../../services/api';
import { formatDate } from '../../utils/formatters';

export function ClientFeedbackPage() {
  const [feedback, setFeedback] = useState([]);
  const [deals, setDeals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [form, setForm] = useState({
    deal_id: '',
    rating_stars: 5,
    review_comments: '',
    support_tickets_count: 0
  });
  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [fbRes, dealsRes] = await Promise.all([clientApi.getFeedback(), clientApi.getDeals()]);
      setFeedback(fbRes.feedback || []);
      setDeals(dealsRes.deals || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const reviewedDealIds = new Set(feedback.map((f) => f.deal_id));
  const unreviewedDeals = deals.filter((d) => !reviewedDealIds.has(d.deal_id));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await clientApi.submitFeedback({
        deal_id: Number(form.deal_id),
        rating_stars: Number(form.rating_stars),
        review_comments: form.review_comments || null,
        support_tickets_count: Number(form.support_tickets_count || 0)
      });
      toast.success('Thank you! Your feedback has been recorded.');
      setDrawerOpen(false);
      setForm({ deal_id: '', rating_stars: 5, review_comments: '', support_tickets_count: 0 });
      loadData();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell
      title="Deal Feedback"
      subtitle="Share ratings and delivery reviews for your completed or active deals."
    >
      <DataTable
        data={feedback}
        loading={loading}
        searchPlaceholder="Search deal ID or review..."
        searchKeys={['deal_id', 'review_comments']}
        actions={
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            disabled={unreviewedDeals.length === 0}
            className="btn-primary"
          >
            <Plus className="h-4 w-4" /> Submit Feedback
          </button>
        }
        columns={[
          { key: 'feedback_id', label: 'ID', render: (r) => <span className="font-mono text-xs">#{r.feedback_id}</span> },
          { key: 'deal_id', label: 'Deal', render: (r) => `Deal #${r.deal_id}` },
          {
            key: 'rating_stars',
            label: 'Rating',
            render: (r) => (
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star
                    key={n}
                    className={`h-4 w-4 ${
                      n <= r.rating_stars ? 'fill-amber-400 text-amber-400' : 'text-zinc-300 dark:text-zinc-700'
                    }`}
                  />
                ))}
              </div>
            )
          },
          { key: 'review_comments', label: 'Comments' },
          { key: 'support_tickets_count', label: 'Tickets' },
          { key: 'created_at', label: 'Date', render: (r) => formatDate(r.created_at) }
        ]}
      />

      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="Submit Deal Feedback"
        subtitle="One review is allowed per deal."
        footer={
          <>
            <button type="button" onClick={() => setDrawerOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" form="client-fb-form" disabled={saving} className="btn-primary">
              {saving ? 'Submitting...' : 'Submit Review'}
            </button>
          </>
        }
      >
        <form id="client-fb-form" onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-zinc-600 dark:text-zinc-400">
              Select Deal *
            </label>
            <select
              required
              value={form.deal_id}
              onChange={(e) => setForm({ ...form, deal_id: e.target.value })}
              className="input-field"
            >
              <option value="">Choose an unreviewed deal...</option>
              {unreviewedDeals.map((d) => (
                <option key={d.deal_id} value={d.deal_id}>
                  Deal #{d.deal_id}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-zinc-600 dark:text-zinc-400">
              Rating (1–5 Stars) *
            </label>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setForm({ ...form, rating_stars: n })}
                  className={`flex items-center gap-1 rounded-xl border px-3 py-2 text-xs font-semibold transition-all ${
                    form.rating_stars >= n
                      ? 'border-amber-500/40 bg-amber-500/10 text-amber-500'
                      : 'border-zinc-200 text-zinc-400 dark:border-zinc-800'
                  }`}
                >
                  <Star className={`h-4 w-4 ${form.rating_stars >= n ? 'fill-amber-400' : ''}`} />
                  {n}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-zinc-600 dark:text-zinc-400">
              Support Tickets Opened
            </label>
            <input
              type="number"
              min="0"
              value={form.support_tickets_count}
              onChange={(e) => setForm({ ...form, support_tickets_count: e.target.value })}
              className="input-field"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-zinc-600 dark:text-zinc-400">
              Review Comments
            </label>
            <textarea
              rows={4}
              value={form.review_comments}
              onChange={(e) => setForm({ ...form, review_comments: e.target.value })}
              placeholder="Share how our delivery team performed..."
              className="input-field"
            />
          </div>
        </form>
      </Drawer>
    </AppShell>
  );
}
