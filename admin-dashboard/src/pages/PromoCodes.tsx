import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Tag, X } from 'lucide-react';
import { api } from '@/lib/api';
import { PromoCode } from '@/lib/types';
import { Card, Skeleton, EmptyState, Button, Input, Badge } from '@/components/ui';

export default function PromoCodes() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ code: '', description: '', discountCoins: '', discountBirr: '', maxUses: '' });
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');

  const { data: promos, isLoading } = useQuery({
    queryKey: ['promo-codes'],
    queryFn: async () => (await api.get<PromoCode[]>('/admin/promo-codes')).data,
  });

  async function createPromo(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    setError('');
    try {
      await api.post('/admin/promo-codes', {
        code: form.code,
        description: form.description || undefined,
        discountCoins: form.discountCoins ? Number(form.discountCoins) : undefined,
        discountBirr: form.discountBirr ? Number(form.discountBirr) : undefined,
        maxUses: form.maxUses ? Number(form.maxUses) : undefined,
      });
      setShowForm(false);
      setForm({ code: '', description: '', discountCoins: '', discountBirr: '', maxUses: '' });
      queryClient.invalidateQueries({ queryKey: ['promo-codes'] });
    } catch (err: any) {
      setError(err?.response?.data?.error ?? 'Could not create promo code.');
    } finally {
      setCreating(false);
    }
  }

  async function toggle(id: string, isActive: boolean) {
    await api.patch(`/admin/promo-codes/${id}/toggle`, { isActive: !isActive });
    queryClient.invalidateQueries({ queryKey: ['promo-codes'] });
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-display font-bold text-2xl">Promo Codes</h1>
        <Button onClick={() => setShowForm((s) => !s)}>
          {showForm ? <X size={16} /> : <Plus size={16} />}
          {showForm ? 'Cancel' : 'New code'}
        </Button>
      </div>

      {showForm && (
        <Card className="mb-6">
          <form onSubmit={createPromo} className="grid grid-cols-2 gap-4">
            <Input label="Code" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} required />
            <Input label="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            <Input label="Bonus coins" type="number" value={form.discountCoins} onChange={(e) => setForm({ ...form, discountCoins: e.target.value })} />
            <Input label="Discount (Birr)" type="number" value={form.discountBirr} onChange={(e) => setForm({ ...form, discountBirr: e.target.value })} />
            <Input label="Max uses" type="number" value={form.maxUses} onChange={(e) => setForm({ ...form, maxUses: e.target.value })} />
            <div className="col-span-2 flex items-center gap-3">
              {error && <p className="text-sm text-signal-red">{error}</p>}
              <Button type="submit" isLoading={creating} className="ml-auto">
                Create
              </Button>
            </div>
          </form>
        </Card>
      )}

      {isLoading ? (
        <Skeleton className="h-16" />
      ) : promos && promos.length > 0 ? (
        <div className="space-y-2">
          {promos.map((p) => (
            <Card key={p.id} className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-volt/10 flex items-center justify-center">
                  <Tag size={15} className="text-volt" />
                </div>
                <div>
                  <p className="font-mono font-semibold text-sm">{p.code}</p>
                  <p className="text-xs text-slate-500">
                    {p.discountBirr ? `${p.discountBirr} Birr off` : ''}
                    {p.discountBirr && p.discountCoins ? ' · ' : ''}
                    {p.discountCoins ? `+${p.discountCoins} bonus coins` : ''}
                    {' · '}
                    {p.usedCount}/{p.maxUses ?? '∞'} used
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Badge tone={p.isActive ? 'success' : 'danger'}>{p.isActive ? 'Active' : 'Inactive'}</Badge>
                <button onClick={() => toggle(p.id, p.isActive)} className="text-xs font-semibold text-volt">
                  {p.isActive ? 'Deactivate' : 'Activate'}
                </button>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState title="No promo codes yet" body="Create one above to offer discounts on coin purchases." />
      )}
    </div>
  );
}
