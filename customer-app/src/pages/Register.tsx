import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Zap } from 'lucide-react';
import { api } from '@/lib/api';
import { Button, Input } from '@/components/ui';

type Step = 'form' | 'otp';

export default function Register() {
  const navigate = useNavigate();
  const [step, setStep] = useState<Step>('form');
  const [form, setForm] = useState({ name: '', phone: '', email: '', password: '' });
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setIsLoading(true);
    try {
      await api.post('/auth/register/customer', {
        name: form.name,
        phone: form.phone,
        email: form.email || undefined,
        password: form.password,
      });
      setStep('otp');
    } catch (err: any) {
      setError(err?.response?.data?.error ?? 'Could not create your account.');
    } finally {
      setIsLoading(false);
    }
  }

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setIsLoading(true);
    try {
      await api.post('/auth/verify-otp', { phone: form.phone, code: otp, purpose: 'SIGNUP_VERIFICATION' });
      navigate('/login');
    } catch (err: any) {
      setError(err?.response?.data?.error ?? 'Incorrect code. Try again.');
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

      {step === 'form' ? (
        <>
          <h1 className="font-display font-semibold text-2xl mt-6 mb-6">Create your account</h1>
          <form onSubmit={handleRegister} className="space-y-4">
            <Input label="Full name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            <Input label="Phone number" type="tel" placeholder="0912345678" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} required />
            <Input label="Email (optional)" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            <Input
              label="Password"
              type="password"
              minLength={8}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              required
            />
            {error && <p className="text-sm text-signal-red">{error}</p>}
            <Button type="submit" className="w-full" isLoading={isLoading}>
              Create account
            </Button>
          </form>
        </>
      ) : (
        <>
          <h1 className="font-display font-semibold text-2xl mt-6 mb-2">Verify your phone</h1>
          <p className="text-sm text-slate-500 mb-6">We sent a 6-digit code to {form.phone}.</p>
          <form onSubmit={handleVerify} className="space-y-4">
            <Input
              label="Verification code"
              inputMode="numeric"
              maxLength={6}
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              className="tracking-[0.5em] text-center font-mono"
              required
            />
            {error && <p className="text-sm text-signal-red">{error}</p>}
            <Button type="submit" className="w-full" isLoading={isLoading}>
              Verify & continue
            </Button>
          </form>
        </>
      )}

      <p className="text-center text-sm text-slate-500 mt-8">
        Already have an account?{' '}
        <Link to="/login" className="text-volt font-semibold">
          Sign in
        </Link>
      </p>
    </div>
  );
}
