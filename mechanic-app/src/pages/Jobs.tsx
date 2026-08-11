import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { api } from '@/lib/api';
import { JobRequest, STATUS_LABELS } from '@/lib/types';
import { Card, Badge, Skeleton, EmptyState } from '@/components/ui';

function toneFor(status: string) {
  if (status === 'COMPLETED') return 'success' as const;
  if (status === 'CANCELLED' || status === 'REJECTED') return 'danger' as const;
  if (status === 'WAITING_OTP') return 'warning' as const;
  return 'default' as const;
}

export default function Jobs() {
  const navigate = useNavigate();
  const { data: jobs, isLoading } = useQuery({
    queryKey: ['jobs'],
    queryFn: async () => (await api.get<JobRequest[]>('/mechanics/jobs')).data,
  });

  return (
    <div className="px-5 pt-8">
      <h1 className="font-display font-bold text-2xl mb-6">Your jobs</h1>

      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-20" />
          <Skeleton className="h-20" />
        </div>
      ) : jobs && jobs.length > 0 ? (
        <div className="space-y-3">
          {jobs.map((j) => (
            <Card key={j.id} onClick={() => navigate(`/jobs/${j.id}`)} className="flex items-center justify-between p-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <p className="font-semibold text-sm">{j.service.name}</p>
                  <Badge tone={toneFor(j.status)}>{STATUS_LABELS[j.status]}</Badge>
                </div>
                <p className="text-xs text-slate-500">{j.customer.name} · {new Date(j.createdAt).toLocaleDateString()}</p>
              </div>
              <ChevronRight size={16} className="text-slate-400 flex-shrink-0" />
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState title="No jobs yet" body="Accepted jobs will show up here." />
      )}
    </div>
  );
}
