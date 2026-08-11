import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Sun, Moon, MapPin, Coins } from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useTheme } from '@/lib/theme';
import { useSocket } from '@/lib/socket';
import { JobRequest } from '@/lib/types';
import { Card, Badge, Skeleton, EmptyState, Button } from '@/components/ui';

export default function Offers() {
  const { user } = useAuth();
  const { theme, toggle } = useTheme();
  const navigate = useNavigate();
  const socketRef = useSocket();
  const queryClient = useQueryClient();
  const [isOnline, setIsOnline] = useState(false);
  const [togglingOnline, setTogglingOnline] = useState(false);

  const { data: offers, isLoading } = useQuery({
    queryKey: ['offers'],
    queryFn: async () => (await api.get<JobRequest[]>('/mechanics/offers')).data,
  });

  useEffect(() => {
    const socket = socketRef.current;
    if (!socket) return;
    const onOffer = () => queryClient.invalidateQueries({ queryKey: ['offers'] });
    socket.on('job:offer', onOffer);
    return () => {
      socket.off('job:offer', onOffer);
    };
  }, [socketRef, queryClient]);

  async function toggleAvailability() {
    setTogglingOnline(true);
    try {
      const next = isOnline ? 'OFFLINE' : 'ONLINE';
      await api.patch('/mechanics/availability', { availability: next });
      setIsOnline(next === 'ONLINE');
      if (next === 'ONLINE' && navigator.geolocation) {
        navigator.geolocation.getCurrentPosition((pos) => {
          api.patch('/mechanics/location', { latitude: pos.coords.latitude, longitude: pos.coords.longitude });
        });
      }
    } finally {
      setTogglingOnline(false);
    }
  }

  const firstName = user?.name?.split(' ')[0] ?? 'there';

  return (
    <div className="px-5 pt-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <p className="text-sm text-slate-500">Welcome back,</p>
          <h1 className="font-display font-bold text-2xl">{firstName}</h1>
        </div>
        <button onClick={toggle} className="w-11 h-11 rounded-2xl glass-card flex items-center justify-center" aria-label="Toggle theme">
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </button>
      </div>

      <Card className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className={`w-2.5 h-2.5 rounded-full ${isOnline ? 'bg-charge animate-pulse' : 'bg-slate-300'}`} />
          <div>
            <p className="font-semibold text-sm">{isOnline ? "You're online" : "You're offline"}</p>
            <p className="text-xs text-slate-500">{isOnline ? 'Receiving job offers nearby' : 'Go online to get jobs'}</p>
          </div>
        </div>
        <Button variant={isOnline ? 'secondary' : 'primary'} onClick={toggleAvailability} isLoading={togglingOnline}>
          {isOnline ? 'Go offline' : 'Go online'}
        </Button>
      </Card>

      <p className="font-display font-semibold mb-3">Job offers</p>
      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
        </div>
      ) : offers && offers.length > 0 ? (
        <div className="space-y-3">
          {offers.map((o) => (
            <Card key={o.id} onClick={() => navigate(`/jobs/${o.id}`)} className="p-4">
              <div className="flex items-start justify-between mb-2">
                <div>
                  <p className="font-semibold text-sm">{o.service.name}</p>
                  <p className="text-xs text-slate-500">{o.vehicle?.make ?? 'EV'} · {o.budgetRange.toLowerCase()} budget</p>
                </div>
                <Badge tone="warning">
                  <Coins size={11} className="inline mr-1" />
                  {o.service.coinCost}
                </Badge>
              </div>
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <MapPin size={12} /> {o.address}
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState
          title={isOnline ? 'No offers right now' : "You're offline"}
          body={isOnline ? "We'll notify you the moment a nearby job comes in." : 'Go online to start receiving job offers.'}
        />
      )}
    </div>
  );
}
