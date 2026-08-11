import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ChevronLeft, Upload, X, MapPin } from 'lucide-react';
import { api } from '@/lib/api';
import { EV_MAKES, SERVICE_CATALOG, ServiceCategory, BudgetRange } from '@/lib/types';
import { Button } from '@/components/ui';
import { LocationPicker } from '@/components/LocationPicker';

type EvMake = (typeof EV_MAKES)[number];

interface FormState {
  evMake: EvMake | null;
  evModel: string;
  serviceCategory: ServiceCategory | null;
  budgetRange: BudgetRange | null;
  description: string;
  photoUrls: string[];
  address: string;
  latitude: number;
  longitude: number;
}

const STEPS = ['Vehicle', 'Service', 'Budget', 'Details', 'Location', 'Review'];
const DEFAULT_COORDS = { lat: 9.0192, lng: 38.7525 }; // Addis Ababa fallback

export default function NewRequest() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const serviceParam = params.get('service');
  const preselectedService = SERVICE_CATALOG.find((s) => s.category === serviceParam)?.category ?? null;

  const [step, setStep] = useState(0);
  const [form, setForm] = useState<FormState>({
    evMake: null,
    evModel: '',
    serviceCategory: preselectedService,
    budgetRange: null,
    description: '',
    photoUrls: [],
    address: '',
    latitude: DEFAULT_COORDS.lat,
    longitude: DEFAULT_COORDS.lng,
  });
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function useMyLocation() {
    navigator.geolocation?.getCurrentPosition((pos) => {
      update('latitude', pos.coords.latitude);
      update('longitude', pos.coords.longitude);
    });
  }

  async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const body = new FormData();
      body.append('file', file);
      const res = await api.post('/uploads/request-media', body, { headers: { 'Content-Type': 'multipart/form-data' } });
      update('photoUrls', [...form.photoUrls, res.data.url]);
    } catch {
      setError('Photo upload failed. Media storage may not be configured yet.');
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit() {
    setSubmitting(true);
    setError('');
    try {
      const res = await api.post('/requests', {
        evMake: form.evMake,
        evModel: form.evModel || undefined,
        serviceCategory: form.serviceCategory,
        budgetRange: form.budgetRange,
        description: form.description || undefined,
        photoUrls: form.photoUrls,
        address: form.address || 'Pinned location',
        latitude: form.latitude,
        longitude: form.longitude,
      });
      navigate(`/requests/${res.data.id}`);
    } catch (err: any) {
      setError(err?.response?.data?.error ?? 'Could not submit your request.');
    } finally {
      setSubmitting(false);
    }
  }

  const canProceed = [
    !!form.evMake,
    !!form.serviceCategory,
    !!form.budgetRange,
    true, // description optional
    true, // location has a default
    true,
  ][step];

  return (
    <div className="px-5 pt-6 pb-8">
      <div className="flex items-center gap-3 mb-6">
        <button
          onClick={() => (step === 0 ? navigate(-1) : setStep(step - 1))}
          className="w-9 h-9 rounded-xl glass-card flex items-center justify-center"
        >
          <ChevronLeft size={18} />
        </button>
        <div className="flex-1 h-1.5 bg-circuit/10 dark:bg-porcelain/10 rounded-full overflow-hidden">
          <div
            className="h-full bg-volt-gradient transition-all duration-300"
            style={{ width: `${((step + 1) / STEPS.length) * 100}%` }}
          />
        </div>
      </div>

      <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">
        Step {step + 1} of {STEPS.length}
      </p>
      <h1 className="font-display font-bold text-xl mb-6">{STEPS[step]}</h1>

      {/* STEP 0: Vehicle */}
      {step === 0 && (
        <div className="grid grid-cols-2 gap-3">
          {EV_MAKES.map((make) => (
            <button
              key={make}
              onClick={() => update('evMake', make)}
              className={`glass-card p-4 text-left transition-colors ${form.evMake === make ? 'border-volt ring-2 ring-volt/30' : ''}`}
            >
              <p className="font-semibold text-sm capitalize">{make.charAt(0) + make.slice(1).toLowerCase()}</p>
            </button>
          ))}
        </div>
      )}

      {/* STEP 1: Service */}
      {step === 1 && (
        <div className="space-y-2.5">
          {SERVICE_CATALOG.map((s) => (
            <button
              key={s.category}
              onClick={() => update('serviceCategory', s.category)}
              className={`w-full glass-card p-4 text-left flex items-center justify-between transition-colors ${
                form.serviceCategory === s.category ? 'border-volt ring-2 ring-volt/30' : ''
              }`}
            >
              <div>
                <p className="font-semibold text-sm">{s.name}</p>
                <p className="text-xs text-slate-500">{s.blurb}</p>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* STEP 2: Budget */}
      {step === 2 && (
        <div className="space-y-3">
          {(['LOW', 'MEDIUM', 'PREMIUM'] as BudgetRange[]).map((b) => (
            <button
              key={b}
              onClick={() => update('budgetRange', b)}
              className={`w-full glass-card p-5 text-left transition-colors ${
                form.budgetRange === b ? 'border-volt ring-2 ring-volt/30' : ''
              }`}
            >
              <p className="font-semibold">{b.charAt(0) + b.slice(1).toLowerCase()} budget</p>
              <p className="text-xs text-slate-500">
                {b === 'LOW' ? 'Value-conscious, essential work only' : b === 'MEDIUM' ? 'Balanced cost and quality' : 'Premium parts & priority service'}
              </p>
            </button>
          ))}
        </div>
      )}

      {/* STEP 3: Details */}
      {step === 3 && (
        <div className="space-y-4">
          <textarea
            className="input-field min-h-32 resize-none"
            placeholder="Describe the issue — what's happening, when it started, any warning lights..."
            value={form.description}
            onChange={(e) => update('description', e.target.value)}
          />
          <div>
            <p className="text-sm font-medium mb-2">Photos</p>
            <div className="flex gap-2 flex-wrap">
              {form.photoUrls.map((url, i) => (
                <div key={i} className="relative w-16 h-16 rounded-xl overflow-hidden">
                  <img src={url} className="w-full h-full object-cover" />
                  <button
                    onClick={() => update('photoUrls', form.photoUrls.filter((_, idx) => idx !== i))}
                    className="absolute top-0.5 right-0.5 bg-circuit/70 rounded-full p-0.5"
                  >
                    <X size={10} className="text-white" />
                  </button>
                </div>
              ))}
              <label className="w-16 h-16 rounded-xl glass-card flex items-center justify-center cursor-pointer">
                <Upload size={16} className={uploading ? 'animate-pulse' : ''} />
                <input type="file" accept="image/*" className="hidden" onChange={handlePhotoUpload} disabled={uploading} />
              </label>
            </div>
          </div>
        </div>
      )}

      {/* STEP 4: Location */}
      {step === 4 && (
        <div className="space-y-4">
          <LocationPicker latitude={form.latitude} longitude={form.longitude} onChange={(lat, lng) => setForm((f) => ({ ...f, latitude: lat, longitude: lng }))} />
          <button onClick={useMyLocation} className="flex items-center gap-2 text-sm font-semibold text-volt">
            <MapPin size={14} /> Use my current location
          </button>
          <input
            className="input-field"
            placeholder="Address / landmark description"
            value={form.address}
            onChange={(e) => update('address', e.target.value)}
          />
        </div>
      )}

      {/* STEP 5: Review */}
      {step === 5 && (
        <div className="space-y-3">
          <div className="glass-card p-4 divide-y divide-porcelain-line dark:divide-circuit-line">
            <Row label="Vehicle" value={form.evMake ?? '—'} />
            <Row label="Service" value={SERVICE_CATALOG.find((s) => s.category === form.serviceCategory)?.name ?? '—'} />
            <Row label="Budget" value={form.budgetRange ?? '—'} />
            <Row label="Photos" value={`${form.photoUrls.length} attached`} />
            <Row label="Location" value={form.address || 'Pinned on map'} />
          </div>
          {error && <p className="text-sm text-signal-red">{error}</p>}
        </div>
      )}

      <div className="mt-8">
        {step < STEPS.length - 1 ? (
          <Button className="w-full" disabled={!canProceed} onClick={() => setStep(step + 1)}>
            Continue
          </Button>
        ) : (
          <Button className="w-full" isLoading={submitting} onClick={handleSubmit}>
            Submit request
          </Button>
        )}
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between py-2.5 first:pt-0 last:pb-0">
      <span className="text-sm text-slate-500">{label}</span>
      <span className="text-sm font-semibold capitalize">{value.toLowerCase()}</span>
    </div>
  );
}
