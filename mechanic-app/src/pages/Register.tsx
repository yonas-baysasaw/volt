import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Zap, Upload, Check } from 'lucide-react';
import { api } from '@/lib/api';
import { Button, Input } from '@/components/ui';

const SPECIALIZATIONS = [
  'INSPECTION',
  'REPAIR',
  'BATTERY_DIAGNOSIS',
  'CHARGING_ISSUE',
  'HOME_CHARGER_INSTALLATION',
  'MAINTENANCE',
  'EMERGENCY',
  'OTHER',
] as const;

type Step = 'form' | 'otp' | 'submitted';

export default function Register() {
  const navigate = useNavigate();
  const [step, setStep] = useState<Step>('form');
  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    password: '',
    nationalId: '',
    yearsExperience: '',
    garageAddress: '',
  });
  const [businessLicenseUrl, setBusinessLicenseUrl] = useState('');
  const [specializations, setSpecializations] = useState<string[]>([]);
  const [otp, setOtp] = useState('');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  function toggleSpecialization(s: string) {
    setSpecializations((cur) => (cur.includes(s) ? cur.filter((x) => x !== s) : [...cur, s]));
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const body = new FormData();
      body.append('file', file);
      const res = await api.post('/uploads/mechanic-documents', body, { headers: { 'Content-Type': 'multipart/form-data' } });
      setBusinessLicenseUrl(res.data.url);
    } catch {
      setError('Document upload failed. Media storage may not be configured on the server yet.');
    } finally {
      setUploading(false);
    }
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (specializations.length === 0) return setError('Select at least one specialization.');
    if (!businessLicenseUrl) return setError('Upload your business license to continue.');

    setIsLoading(true);
    try {
      await api.post('/auth/register/mechanic', {
        name: form.name,
        phone: form.phone,
        email: form.email || undefined,
        password: form.password,
        nationalId: form.nationalId,
        businessLicenseUrl,
        yearsExperience: Number(form.yearsExperience),
        garageAddress: form.garageAddress,
        specializations,
      });
      setStep('otp');
    } catch (err: any) {
      setError(err?.response?.data?.error ?? 'Could not submit your application.');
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
      setStep('submitted');
    } catch (err: any) {
      setError(err?.response?.data?.error ?? 'Incorrect code.');
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col justify-center px-6 py-12 max-w-md mx-auto">
      <div className="flex items-center gap-2 mb-6">
        <div className="w-10 h-10 rounded-2xl bg-volt-gradient flex items-center justify-center">
          <Zap size={20} className="text-white" fill="white" />
        </div>
        <span className="font-display font-bold text-xl">Volt Mechanic</span>
      </div>

      {step === 'form' && (
        <>
          <h1 className="font-display font-semibold text-2xl mb-6">Apply as a mechanic</h1>
          <form onSubmit={handleRegister} className="space-y-4">
            <Input label="Full name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            <Input label="Phone number" type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} required />
            <Input label="Email (optional)" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            <Input label="Password" type="password" minLength={8} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
            <Input label="National ID" value={form.nationalId} onChange={(e) => setForm({ ...form, nationalId: e.target.value })} required />
            <Input
              label="Years of experience"
              type="number"
              min={0}
              value={form.yearsExperience}
              onChange={(e) => setForm({ ...form, yearsExperience: e.target.value })}
              required
            />
            <Input label="Garage address" value={form.garageAddress} onChange={(e) => setForm({ ...form, garageAddress: e.target.value })} required />

            <div>
              <span className="block text-sm font-medium mb-1.5 text-slate-600 dark:text-slate-300">Specializations</span>
              <div className="flex flex-wrap gap-2">
                {SPECIALIZATIONS.map((s) => (
                  <button
                    type="button"
                    key={s}
                    onClick={() => toggleSpecialization(s)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                      specializations.includes(s)
                        ? 'bg-volt text-white border-volt'
                        : 'border-porcelain-line dark:border-circuit-line text-slate-500'
                    }`}
                  >
                    {s.replace(/_/g, ' ').toLowerCase()}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="block text-sm font-medium mb-1.5 text-slate-600 dark:text-slate-300">Business license</span>
              {businessLicenseUrl ? (
                <div className="flex items-center gap-2 text-sm text-charge-600 font-medium">
                  <Check size={16} /> Uploaded
                </div>
              ) : (
                <label className="btn-secondary w-full cursor-pointer text-sm">
                  <Upload size={14} className={uploading ? 'animate-pulse' : ''} />
                  {uploading ? 'Uploading…' : 'Upload document'}
                  <input type="file" accept="image/*,.pdf" className="hidden" onChange={handleFileUpload} disabled={uploading} />
                </label>
              )}
            </div>

            {error && <p className="text-sm text-signal-red">{error}</p>}
            <Button type="submit" className="w-full" isLoading={isLoading}>
              Submit application
            </Button>
          </form>
        </>
      )}

      {step === 'otp' && (
        <>
          <h1 className="font-display font-semibold text-2xl mb-2">Verify your phone</h1>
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
              Verify
            </Button>
          </form>
        </>
      )}

      {step === 'submitted' && (
        <div className="text-center py-10">
          <div className="w-14 h-14 rounded-2xl bg-charge/10 flex items-center justify-center mx-auto mb-4">
            <Check size={24} className="text-charge-600" />
          </div>
          <h1 className="font-display font-semibold text-xl mb-2">Application submitted</h1>
          <p className="text-sm text-slate-500 mb-6">
            Your phone is verified. Volt's team will review your documents — you'll be notified once approved and can start
            accepting jobs.
          </p>
          <Button className="w-full" onClick={() => navigate('/login')}>
            Go to sign in
          </Button>
        </div>
      )}

      {step === 'form' && (
        <p className="text-center text-sm text-slate-500 mt-8">
          Already applied?{' '}
          <Link to="/login" className="text-volt font-semibold">
            Sign in
          </Link>
        </p>
      )}
    </div>
  );
}
