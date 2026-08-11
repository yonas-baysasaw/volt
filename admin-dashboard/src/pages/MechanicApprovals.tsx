import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Check, X, ExternalLink } from 'lucide-react';
import { api } from '@/lib/api';
import { PendingMechanic } from '@/lib/types';
import { Card, Skeleton, EmptyState, Button, Badge } from '@/components/ui';

export default function MechanicApprovals() {
  const queryClient = useQueryClient();
  const [busyId, setBusyId] = useState<string | null>(null);

  const { data: mechanics, isLoading } = useQuery({
    queryKey: ['pending-mechanics'],
    queryFn: async () => (await api.get<PendingMechanic[]>('/admin/mechanics/pending')).data,
  });

  async function review(id: string, approve: boolean) {
    setBusyId(id);
    try {
      await api.post(`/admin/mechanics/${id}/review`, { approve });
      queryClient.invalidateQueries({ queryKey: ['pending-mechanics'] });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div>
      <h1 className="font-display font-bold text-2xl mb-6">Mechanic Approvals</h1>

      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
        </div>
      ) : mechanics && mechanics.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {mechanics.map((m) => (
            <Card key={m.id}>
              <div className="flex items-start justify-between mb-3">
                <div>
                  <p className="font-semibold">{m.user.name}</p>
                  <p className="text-xs text-slate-500">{m.user.phone} · {m.user.email ?? 'no email'}</p>
                </div>
                <Badge tone="warning">Pending</Badge>
              </div>

              <div className="space-y-1.5 text-sm mb-3">
                <p><span className="text-slate-500">National ID:</span> {m.nationalId}</p>
                <p><span className="text-slate-500">Experience:</span> {m.yearsExperience} years</p>
                <p><span className="text-slate-500">Garage:</span> {m.garageAddress}</p>
              </div>

              <div className="flex flex-wrap gap-1.5 mb-3">
                {m.specializations.map((s) => (
                  <span key={s} className="text-[10px] font-semibold px-2 py-1 rounded-full bg-volt/10 text-volt">
                    {s.replace(/_/g, ' ').toLowerCase()}
                  </span>
                ))}
              </div>

              <a
                href={m.businessLicenseUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs font-semibold text-volt mb-4"
              >
                View business license <ExternalLink size={12} />
              </a>

              <div className="flex gap-2">
                <Button variant="secondary" className="flex-1 text-sm" onClick={() => review(m.id, false)} isLoading={busyId === m.id}>
                  <X size={14} /> Reject
                </Button>
                <Button className="flex-1 text-sm" onClick={() => review(m.id, true)} isLoading={busyId === m.id}>
                  <Check size={14} /> Approve
                </Button>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState title="No pending applications" body="New mechanic sign-ups will appear here for review." />
      )}
    </div>
  );
}
