import { useState } from 'react';
import { motion } from 'framer-motion';
import { Star, X } from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui';

const DIMENSIONS = [
  { key: 'qualityRating', label: 'Quality' },
  { key: 'speedRating', label: 'Speed' },
  { key: 'professionalismRating', label: 'Professionalism' },
  { key: 'communicationRating', label: 'Communication' },
  { key: 'overallRating', label: 'Overall' },
] as const;

export function ReviewModal({ requestId, onClose }: { requestId: string; onClose: () => void }) {
  const [ratings, setRatings] = useState<Record<string, number>>({});
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  async function submit() {
    if (DIMENSIONS.some((d) => !ratings[d.key])) {
      setError('Please rate every category.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      await api.post(`/requests/${requestId}/review`, { ...ratings, comment: comment || undefined });
      setDone(true);
      setTimeout(onClose, 1200);
    } catch (err: any) {
      setError(err?.response?.data?.error ?? 'Could not submit your review.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-circuit/40 backdrop-blur-sm">
      <motion.div
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        transition={{ type: 'spring', damping: 30, stiffness: 300 }}
        className="w-full max-w-md glass-card rounded-t-3xl rounded-b-none p-6"
      >
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-display font-bold text-lg">Rate your service</h2>
          <button onClick={onClose} className="w-8 h-8 rounded-xl bg-circuit/5 dark:bg-porcelain/10 flex items-center justify-center">
            <X size={16} />
          </button>
        </div>

        {done ? (
          <p className="text-center py-8 font-semibold text-charge-600">Thanks for your feedback! ⚡</p>
        ) : (
          <>
            <div className="space-y-4 mb-4">
              {DIMENSIONS.map((d) => (
                <div key={d.key} className="flex items-center justify-between">
                  <span className="text-sm font-medium">{d.label}</span>
                  <div className="flex gap-1">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button key={n} onClick={() => setRatings((r) => ({ ...r, [d.key]: n }))}>
                        <Star
                          size={22}
                          className={n <= (ratings[d.key] ?? 0) ? 'fill-signal-amber text-signal-amber' : 'text-slate-300'}
                        />
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <textarea
              className="input-field min-h-20 resize-none mb-3"
              placeholder="Anything else to share? (optional)"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
            />
            {error && <p className="text-sm text-signal-red mb-3">{error}</p>}
            <Button className="w-full" isLoading={submitting} onClick={submit}>
              Submit review
            </Button>
          </>
        )}
      </motion.div>
    </div>
  );
}
