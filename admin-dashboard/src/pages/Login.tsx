import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Zap } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { Button, Input } from '@/components/ui';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setIsLoading(true);
    try {
      await login(phone, password);
      navigate('/');
    } catch (err: any) {
      setError(err?.response?.data?.error ?? err?.message ?? 'Could not sign in.');
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col justify-center px-6 max-w-sm mx-auto">
      <div className="flex items-center gap-2 mb-2">
        <div className="w-10 h-10 rounded-2xl bg-volt-gradient flex items-center justify-center">
          <Zap size={20} className="text-white" fill="white" />
        </div>
        <span className="font-display font-bold text-xl">Volt Admin</span>
      </div>
      <p className="text-slate-500 text-sm mb-8">Sign in to manage the platform</p>

      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Phone number or email"
          type="text"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="0911000001 or admin@volt.test"
          required
        />
        <Input label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        {error && <p className="text-sm text-signal-red">{error}</p>}
        <Button type="submit" className="w-full" isLoading={isLoading}>
          Sign in
        </Button>
      </form>

      <p className="text-xs text-slate-400 mt-8">
        Admin accounts are provisioned directly in the database — there's no public sign-up for this dashboard.
      </p>
    </div>
  );
}
