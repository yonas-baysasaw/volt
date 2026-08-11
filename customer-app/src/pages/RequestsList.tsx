import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { api } from '@/lib/api';
import { ServiceRequest, STATUS_LABELS } from '@/lib/types';
import { Card, Badge, Skeleton, EmptyState } from '@/components/ui';

function toneFor(status: string) {
  if (status === 'COMPLETED') return 'success' as const;
  if (status === 'CANCELLED' || status === 'REJECTED') return 'danger' as const;
  if (status === 'WAITING_OTP') return 'warning' as const;
  return 'default' as const;
}

export default function RequestsList() {
  const navigate = useNavigate();
  const { data: requests, isLoading } = useQuery({
    queryKey: ['my-requests'],
    queryFn: async () => (await api.get<ServiceRequest[]>('/requests/mine')).data,
  });

  return (
    <div className="px-5 pt-6">
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => navigate('/')} className="w-9 h-9 rounded-xl glass-card flex items-center justify-center">
          <ChevronLeft size={18} />
        </button>
        <h1 className="font-display font-bold text-xl">Your requests</h1>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-20" />
          <Skeleton className="h-20" />
          <Skeleton className="h-20" />
        </div>
      ) : requests && requests.length > 0 ? (
        <div className="space-y-3">
          {requests.map((r) => (
            <Card key={r.id} onClick={() => navigate(`/requests/${r.id}`)} className="flex items-center justify-between p-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <p className="font-semibold text-sm">{r.service.name}</p>
                  <Badge tone={toneFor(r.status)}>{STATUS_LABELS[r.status]}</Badge>
                </div>
                <p className="text-xs text-slate-500">{new Date(r.createdAt).toLocaleDateString()} · {r.address}</p>
              </div>
              <ChevronRight size={16} className="text-slate-400 flex-shrink-0" />
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState title="No requests yet" body="When you request a service, it'll show up here." />
      )}
    </div>
  );
}
