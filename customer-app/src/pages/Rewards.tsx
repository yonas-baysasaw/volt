import { useQuery } from '@tanstack/react-query';
import { Gift, Copy, Check, Star } from 'lucide-react';
import { useState } from 'react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { Card, EmptyState, Skeleton } from '@/components/ui';

interface Favorite {
  id: string;
  mechanic: {
    id: string;
    averageRating: number;
    user: { name: string; profilePictureUrl: string | null };
  };
}

export default function Rewards() {
  const { user } = useAuth();
  const [copied, setCopied] = useState(false);

  const { data: favorites, isLoading } = useQuery({
    queryKey: ['favorites'],
    queryFn: async () => (await api.get<Favorite[]>('/favorites')).data,
  });

  function copyReferral() {
    if (!user) return;
    navigator.clipboard.writeText(user.id); // referral code isn't in the login payload today; falls back gracefully
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <div className="px-5 pt-8">
      <h1 className="font-display font-bold text-2xl mb-6">Rewards</h1>

      <div className="rounded-3xl bg-volt-gradient p-6 mb-6 relative overflow-hidden">
        <div className="absolute -right-6 -top-6 w-28 h-28 rounded-full bg-white/10" />
        <Gift size={24} className="text-white mb-3" />
        <p className="text-white/80 text-xs uppercase tracking-wide font-semibold mb-1">Loyalty points</p>
        <p className="font-display font-bold text-3xl text-white">0</p>
        <p className="text-white/70 text-xs mt-1">Earn points every time you complete a service</p>
      </div>

      <Card className="mb-6">
        <p className="font-semibold text-sm mb-1">Invite friends</p>
        <p className="text-xs text-slate-500 mb-3">You both get bonus points when they complete their first service.</p>
        <button onClick={copyReferral} className="btn-secondary w-full text-sm">
          {copied ? <Check size={14} /> : <Copy size={14} />}
          {copied ? 'Copied!' : 'Copy referral link'}
        </button>
      </Card>

      <p className="font-display font-semibold mb-3">Favorite mechanics</p>
      {isLoading ? (
        <Skeleton className="h-16" />
      ) : favorites && favorites.length > 0 ? (
        <div className="space-y-2">
          {favorites.map((f) => (
            <Card key={f.id} className="flex items-center gap-3 p-4">
              <div className="w-10 h-10 rounded-xl bg-volt-gradient-soft flex items-center justify-center font-display font-bold text-volt">
                {f.mechanic.user.name.charAt(0)}
              </div>
              <div className="flex-1">
                <p className="font-semibold text-sm">{f.mechanic.user.name}</p>
                <div className="flex items-center gap-1 text-xs text-slate-500">
                  <Star size={11} className="fill-signal-amber text-signal-amber" />
                  {f.mechanic.averageRating.toFixed(1)}
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState title="No favorites yet" body="Mechanics you like will show up here for quick rebooking." />
      )}
    </div>
  );
}
