import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Zap, Sun, Moon, AlertTriangle, ChevronRight } from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useTheme } from '@/lib/theme';
import { SERVICE_CATALOG, ServiceRequest } from '@/lib/types';
import { Card, Skeleton } from '@/components/ui';
import { StatusBattery } from '@/components/StatusBattery';

export default function Home() {
  const { user } = useAuth();
  const { theme, toggle } = useTheme();
  const navigate = useNavigate();

  const { data: requests, isLoading } = useQuery({
    queryKey: ['my-requests'],
    queryFn: async () => (await api.get<ServiceRequest[]>('/requests/mine')).data,
  });

  const activeRequest = requests?.find((r) => !['COMPLETED', 'CANCELLED', 'REJECTED'].includes(r.status));
  const firstName = user?.name?.split(' ')[0] ?? 'there';

  return (
    <div className="px-5 pt-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <p className="text-sm text-slate-500">Good to see you,</p>
          <h1 className="font-display font-bold text-2xl">{firstName}</h1>
        </div>
        <button
          onClick={toggle}
          className="w-11 h-11 rounded-2xl glass-card flex items-center justify-center"
          aria-label="Toggle dark mode"
        >
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </button>
      </div>

      {/* Active request tracker */}
      {activeRequest && (
        <button onClick={() => navigate(`/requests/${activeRequest.id}`)} className="block w-full text-left mb-6">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Active request</p>
          <StatusBattery status={activeRequest.status} />
        </button>
      )}

      {/* Hero */}
      <div className="relative overflow-hidden rounded-3xl bg-volt-gradient p-6 mb-6">
        <div className="absolute -right-6 -top-6 w-32 h-32 rounded-full bg-white/10" />
        <div className="absolute -right-2 top-8 w-16 h-16 rounded-full bg-white/10" />
        <Zap size={28} className="text-white mb-3" fill="white" />
        <h2 className="font-display font-bold text-white text-xl mb-1">Need an EV expert?</h2>
        <p className="text-white/80 text-sm mb-4">Certified mechanics, verified by Volt.</p>
        <button
          onClick={() => navigate('/requests/new')}
          className="bg-white text-volt font-semibold text-sm px-4 py-2.5 rounded-2xl inline-flex items-center gap-1"
        >
          Request a service <ChevronRight size={16} />
        </button>
      </div>

      {/* Emergency button */}
      <button
        onClick={() => navigate('/requests/new?service=EMERGENCY')}
        className="w-full flex items-center gap-3 rounded-2xl bg-signal-red/10 border border-signal-red/20 px-4 py-3.5 mb-6"
      >
        <div className="w-9 h-9 rounded-xl bg-signal-red flex items-center justify-center flex-shrink-0">
          <AlertTriangle size={18} className="text-white" />
        </div>
        <div className="text-left">
          <p className="font-semibold text-sm text-signal-red">Emergency assistance</p>
          <p className="text-xs text-slate-500">Stranded or unsafe? Get help now.</p>
        </div>
      </button>

      {/* Service categories */}
      <p className="font-display font-semibold mb-3">What do you need?</p>
      <div className="grid grid-cols-2 gap-3 mb-8">
        {SERVICE_CATALOG.map((s) => (
          <button
            key={s.category}
            onClick={() => navigate(`/requests/new?service=${s.category}`)}
            className="glass-card p-4 text-left hover:border-volt/30 transition-colors"
          >
            <p className="font-semibold text-sm mb-0.5">{s.name}</p>
            <p className="text-xs text-slate-500">{s.blurb}</p>
          </button>
        ))}
      </div>

      {/* Recent requests preview */}
      <div className="flex items-center justify-between mb-3">
        <p className="font-display font-semibold">Recent requests</p>
        <button onClick={() => navigate('/requests')} className="text-xs font-semibold text-volt">
          See all
        </button>
      </div>
      {isLoading ? (
        <div className="space-y-2">
          <Skeleton className="h-16" />
          <Skeleton className="h-16" />
        </div>
      ) : requests && requests.length > 0 ? (
        <div className="space-y-2">
          {requests.slice(0, 3).map((r) => (
            <Card key={r.id} className="p-4 flex items-center justify-between cursor-pointer" onClick={() => navigate(`/requests/${r.id}`)}>
              <div>
                <p className="font-semibold text-sm">{r.service.name}</p>
                <p className="text-xs text-slate-500">{new Date(r.createdAt).toLocaleDateString()}</p>
              </div>
              <ChevronRight size={16} className="text-slate-400" />
            </Card>
          ))}
        </div>
      ) : (
        <p className="text-sm text-slate-500">No requests yet. Get started above.</p>
      )}
    </div>
  );
}
