import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { MapPin, Star, Coins, X, Check } from 'lucide-react';
import { api } from '@/lib/api';
import { SearchingRequest, NearbyMechanic } from '@/lib/types';
import { Card, Badge, Skeleton, EmptyState, Button } from '@/components/ui';

export default function Queue() {
  const queryClient = useQueryClient();
  const [selected, setSelected] = useState<SearchingRequest | null>(null);
  const [assigning, setAssigning] = useState<string | null>(null);

  const { data: requests, isLoading } = useQuery({
    queryKey: ['queue'],
    queryFn: async () => (await api.get<SearchingRequest[]>('/admin/requests/searching')).data,
    refetchInterval: 10000,
  });

  const { data: nearby, isLoading: loadingNearby } = useQuery({
    queryKey: ['nearby', selected?.id],
    queryFn: async () => (await api.get<NearbyMechanic[]>(`/admin/requests/${selected!.id}/nearby-mechanics`)).data,
    enabled: !!selected,
  });

  async function assign(mechanicId: string) {
    if (!selected) return;
    setAssigning(mechanicId);
    try {
      await api.post(`/admin/requests/${selected.id}/assign`, { mechanicId });
      setSelected(null);
      queryClient.invalidateQueries({ queryKey: ['queue'] });
    } catch (err: any) {
      alert(err?.response?.data?.error ?? 'Could not assign this mechanic.');
    } finally {
      setAssigning(null);
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div>
        <h1 className="font-display font-bold text-2xl mb-6">Request Queue</h1>

        {isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
          </div>
        ) : requests && requests.length > 0 ? (
          <div className="space-y-3">
            {requests.map((r) => (
              <Card
                key={r.id}
                onClick={() => setSelected(r)}
                className={selected?.id === r.id ? 'border-volt ring-2 ring-volt/30' : ''}
              >
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <p className="font-semibold text-sm">{r.service.name}</p>
                    <p className="text-xs text-slate-500">{r.customer.name} · {r.vehicle?.make ?? 'EV'}</p>
                  </div>
                  <Badge>{r.budgetRange.toLowerCase()}</Badge>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-slate-500">
                  <MapPin size={12} /> {r.address}
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <EmptyState title="Queue is empty" body="New requests will appear here as they come in." />
        )}
      </div>

      <div>
        <div className="flex items-center justify-between mb-6">
          <h2 className="font-display font-bold text-lg">
            {selected ? `Nearby mechanics — ${selected.service.name}` : 'Select a request'}
          </h2>
          {selected && (
            <button onClick={() => setSelected(null)} className="w-8 h-8 rounded-xl bg-circuit/5 dark:bg-porcelain/10 flex items-center justify-center">
              <X size={14} />
            </button>
          )}
        </div>

        {!selected ? (
          <EmptyState title="No request selected" body="Pick a request from the queue to see ranked nearby mechanics." />
        ) : loadingNearby ? (
          <div className="space-y-3">
            <Skeleton className="h-20" />
            <Skeleton className="h-20" />
          </div>
        ) : nearby && nearby.length > 0 ? (
          <div className="space-y-3">
            {nearby.map((m) => (
              <Card key={m.id} className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-volt-gradient-soft flex items-center justify-center font-display font-bold text-volt flex-shrink-0">
                  {m.user.name.charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm truncate">{m.user.name}</p>
                  <div className="flex items-center gap-3 text-xs text-slate-500">
                    <span className="flex items-center gap-1">
                      <Star size={11} className="fill-signal-amber text-signal-amber" /> {m.averageRating.toFixed(1)}
                    </span>
                    <span>{m.distanceKm.toFixed(1)} km</span>
                    <span className="flex items-center gap-1">
                      <Coins size={11} /> {m.wallet?.coinBalance ?? 0}
                    </span>
                  </div>
                </div>
                <Button
                  onClick={() => assign(m.id)}
                  isLoading={assigning === m.id}
                  disabled={!m.hasSufficientCoins}
                  className="flex-shrink-0 !px-3 !py-2 text-xs"
                >
                  <Check size={14} /> Assign
                </Button>
              </Card>
            ))}
          </div>
        ) : (
          <EmptyState title="No mechanics available" body="No approved, online mechanics with this specialization are nearby." />
        )}
      </div>
    </div>
  );
}
