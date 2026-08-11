import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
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
      setError(err?.response?.data?.error ?? err?.message ?? 'Could not sign in. Check your details and try again.');
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col justify-center px-6 py-12 max-w-md mx-auto">
      <div className="flex items-center gap-2 mb-2">
        <div className="w-10 h-10 rounded-2xl bg-volt-gradient flex items-center justify-center">
          <Zap size={20} className="text-white" fill="white" />
        </div>
        <span className="font-display font-bold text-xl">Volt</span>
      </div>
      <p className="text-slate-500 text-sm mb-8">Powering Trust in Every EV</p>

      <h1 className="font-display font-semibold text-2xl mb-6">Welcome back</h1>

      <form onSubmit={handleSubmit} className="space-y-4">
        <Input label="Phone number" type="tel" placeholder="0912345678" value={phone} onChange={(e) => setPhone(e.target.value)} required />
        <Input label="Password" type="password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} required />
        {error && <p className="text-sm text-signal-red">{error}</p>}
        <Button type="submit" className="w-full" isLoading={isLoading}>
          Sign in
        </Button>
      </form>

      <p className="text-center text-sm text-slate-500 mt-8">
        New to Volt?{' '}
        <Link to="/register" className="text-volt font-semibold">
          Create an account
        </Link>
      </p>
    </div>
  );
}
