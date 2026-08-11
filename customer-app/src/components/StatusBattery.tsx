import { motion } from 'framer-motion';
import { RequestStatus, REQUEST_STATUS_ORDER, STATUS_LABELS } from '@/lib/types';

interface Props {
  status: RequestStatus;
}

/**
 * Volt's signature status element: the job's progress through the 9-step
 * lifecycle is rendered as a battery filling with charge — literalizing
 * "powering trust" rather than a generic progress bar or numbered stepper.
 */
export function StatusBattery({ status }: Props) {
  if (status === 'CANCELLED' || status === 'REJECTED') {
    return (
      <div className="glass-card p-4 flex items-center gap-3">
        <div className="w-3 h-3 rounded-full bg-signal-red" />
        <p className="text-sm font-medium text-signal-red">{STATUS_LABELS[status]}</p>
      </div>
    );
  }

  const currentIdx = REQUEST_STATUS_ORDER.indexOf(status);
  const pct = ((currentIdx + 1) / REQUEST_STATUS_ORDER.length) * 100;

  return (
    <div className="glass-card p-5">
      <div className="flex items-center justify-between mb-3">
        <p className="font-display font-semibold text-sm">{STATUS_LABELS[status]}</p>
        <span className="font-mono text-xs text-slate-500">{Math.round(pct)}%</span>
      </div>

      {/* Battery shell */}
      <div className="relative h-8 rounded-xl border-2 border-circuit/20 dark:border-porcelain/20 flex items-center p-1">
        <motion.div
          className="h-full rounded-lg bg-volt-gradient"
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
        />
        {/* battery nub */}
        <div className="absolute -right-1.5 top-1/2 -translate-y-1/2 w-1.5 h-3.5 rounded-r-sm bg-circuit/20 dark:bg-porcelain/20" />
      </div>

      <div className="flex justify-between mt-3">
        {REQUEST_STATUS_ORDER.map((s, i) => (
          <div
            key={s}
            className={`w-1.5 h-1.5 rounded-full transition-colors ${
              i <= currentIdx ? 'bg-charge' : 'bg-circuit/15 dark:bg-porcelain/15'
            }`}
          />
        ))}
      </div>
    </div>
  );
}
