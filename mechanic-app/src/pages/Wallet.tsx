import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Coins, Tag, Check } from 'lucide-react';
import { api } from '@/lib/api';
import { Wallet as WalletType, CoinPackage } from '@/lib/types';
import { Card, Button, Skeleton, Badge } from '@/components/ui';

export default function Wallet() {
  const queryClient = useQueryClient();
  const [selectedPkg, setSelectedPkg] = useState<CoinPackage | null>(null);
  const [provider, setProvider] = useState('CHAPA');
  const [promoCode, setPromoCode] = useState('');
  const [purchasing, setPurchasing] = useState(false);
  const [result, setResult] = useState<{ reference: string; amountBirr: number; coins: number } | null>(null);
  const [error, setError] = useState('');

  const { data: wallet, isLoading: loadingWallet } = useQuery({
    queryKey: ['wallet'],
    queryFn: async () => (await api.get<WalletType>('/wallet/me')).data,
  });

  const { data: packages, isLoading: loadingPkgs } = useQuery({
    queryKey: ['coin-packages'],
    queryFn: async () => (await api.get<CoinPackage[]>('/wallet/coin-packages')).data,
  });

  async function purchase() {
    if (!selectedPkg) return;
    setPurchasing(true);
    setError('');
    try {
      const res = await api.post('/wallet/coin-packages/purchase', {
        coinPackageId: selectedPkg.id,
        provider,
        promoCode: promoCode || undefined,
      });
      setResult(res.data);
    } catch (err: any) {
      setError(err?.response?.data?.error ?? 'Could not start the purchase.');
    } finally {
      setPurchasing(false);
    }
  }

  function reset() {
    setSelectedPkg(null);
    setResult(null);
    setPromoCode('');
    queryClient.invalidateQueries({ queryKey: ['wallet'] });
  }

  return (
    <div className="px-5 pt-8 pb-10">
      <h1 className="font-display font-bold text-2xl mb-6">Wallet</h1>

      <div className="rounded-3xl bg-volt-gradient p-6 mb-6 relative overflow-hidden">
        <div className="absolute -right-6 -top-6 w-28 h-28 rounded-full bg-white/10" />
        <Coins size={24} className="text-white mb-3" />
        <p className="text-white/80 text-xs uppercase tracking-wide font-semibold mb-1">Volt Coin balance</p>
        {loadingWallet ? (
          <div className="h-9 w-24 bg-white/20 rounded-lg animate-pulse" />
        ) : (
          <p className="font-display font-mono font-bold text-3xl text-white">{wallet?.coinBalance ?? 0}</p>
        )}
      </div>

      {!selectedPkg && !result && (
        <>
          <p className="font-display font-semibold mb-3">Buy Volt Coins</p>
          {loadingPkgs ? (
            <div className="space-y-2">
              <Skeleton className="h-16" />
              <Skeleton className="h-16" />
            </div>
          ) : (
            <div className="space-y-2 mb-6">
              {packages?.map((p) => (
                <Card key={p.id} onClick={() => setSelectedPkg(p)} className="flex items-center justify-between p-4">
                  <div>
                    <p className="font-semibold text-sm">{p.coins} coins</p>
                    {p.label && <p className="text-xs text-slate-500">{p.label}</p>}
                  </div>
                  <p className="font-mono font-semibold text-sm">{p.birrPrice} Birr</p>
                </Card>
              ))}
            </div>
          )}

          <p className="font-display font-semibold mb-3">Recent activity</p>
          <div className="space-y-2">
            {wallet?.transactions?.length ? (
              wallet.transactions.map((t) => (
                <Card key={t.id} className="flex items-center justify-between p-3.5">
                  <div>
                    <p className="text-sm font-medium">{t.description ?? t.type}</p>
                    <p className="text-xs text-slate-500">{new Date(t.createdAt).toLocaleDateString()}</p>
                  </div>
                  <span className={`font-mono text-sm font-semibold ${t.amount >= 0 ? 'text-charge-600' : 'text-signal-red'}`}>
                    {t.amount >= 0 ? '+' : ''}
                    {t.amount}
                  </span>
                </Card>
              ))
            ) : (
              <p className="text-sm text-slate-500">No transactions yet.</p>
            )}
          </div>
        </>
      )}

      {selectedPkg && !result && (
        <Card>
          <p className="font-semibold mb-1">{selectedPkg.coins} coins for {selectedPkg.birrPrice} Birr</p>
          <p className="text-xs text-slate-500 mb-4">Choose a payment method</p>

          <div className="grid grid-cols-2 gap-2 mb-4">
            {['CHAPA', 'TELEBIRR', 'CBE_BIRR', 'AWASH', 'DASHEN', 'SANTIMPAY'].map((p) => (
              <button
                key={p}
                onClick={() => setProvider(p)}
                className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors ${
                  provider === p ? 'border-volt bg-volt/5 text-volt' : 'border-porcelain-line dark:border-circuit-line text-slate-500'
                }`}
              >
                {p.replace('_', ' ')}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 mb-4">
            <Tag size={14} className="text-slate-400" />
            <input
              className="input-field flex-1"
              placeholder="Promo code (optional)"
              value={promoCode}
              onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
            />
          </div>

          {error && <p className="text-sm text-signal-red mb-3">{error}</p>}

          <div className="flex gap-2">
            <Button variant="secondary" className="flex-1" onClick={() => setSelectedPkg(null)}>
              Back
            </Button>
            <Button className="flex-1" onClick={purchase} isLoading={purchasing}>
              Continue
            </Button>
          </div>
        </Card>
      )}

      {result && (
        <Card className="text-center py-8">
          <div className="w-14 h-14 rounded-2xl bg-charge/10 flex items-center justify-center mx-auto mb-4">
            <Check size={24} className="text-charge-600" />
          </div>
          <p className="font-semibold mb-1">Payment initiated</p>
          <p className="text-sm text-slate-500 mb-1">
            Reference <span className="font-mono">{result.reference}</span>
          </p>
          <p className="text-xs text-slate-500 mb-6">
            Complete checkout with your provider for {result.amountBirr} Birr. Your balance updates automatically —{' '}
            {result.coins} coins.
          </p>
          <Button className="w-full" onClick={reset}>
            Done
          </Button>
        </Card>
      )}
    </div>
  );
}
