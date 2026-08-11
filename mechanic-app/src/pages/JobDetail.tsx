import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronLeft, Phone, MessageCircle, Navigation, X, Check } from 'lucide-react';
import { api } from '@/lib/api';
import { useSocket } from '@/lib/socket';
import { JobRequest, NEXT_STATUS, STATUS_LABELS } from '@/lib/types';
import { Button, Card } from '@/components/ui';
import { ChatPanel } from '@/components/ChatPanel';

export default function JobDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const socketRef = useSocket();
  const [showChat, setShowChat] = useState(false);
  const [showInspection, setShowInspection] = useState(false);
  const [findings, setFindings] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const { data: job, isLoading } = useQuery({
    queryKey: ['job', id],
    queryFn: async () => (await api.get<JobRequest>(`/requests/${id}`)).data,
    enabled: !!id,
  });

  // Broadcast live GPS while actively en route
  useEffect(() => {
    if (job?.status !== 'ON_THE_WAY' || !id) return;
    const watchId = navigator.geolocation?.watchPosition((pos) => {
      socketRef.current?.emit('mechanic:location', {
        requestId: id,
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
      });
    });
    return () => {
      if (watchId) navigator.geolocation?.clearWatch(watchId);
    };
  }, [job?.status, id, socketRef]);

  useEffect(() => {
    const socket = socketRef.current;
    if (!socket || !id) return;
    socket.emit('request:join', id);
    const onStatus = () => queryClient.invalidateQueries({ queryKey: ['job', id] });
    socket.on('request:status', onStatus);
    return () => {
      socket.off('request:status', onStatus);
    };
  }, [socketRef, id, queryClient]);

  async function accept() {
    setBusy(true);
    setError('');
    try {
      await api.post(`/mechanics/jobs/${id}/accept`);
      queryClient.invalidateQueries({ queryKey: ['job', id] });
      queryClient.invalidateQueries({ queryKey: ['offers'] });
    } catch (err: any) {
      const msg = err?.response?.data?.error ?? 'Could not accept this job.';
      setError(err?.response?.status === 402 ? `${msg} Top up your Volt Coins to continue.` : msg);
    } finally {
      setBusy(false);
    }
  }

  async function reject() {
    setBusy(true);
    try {
      await api.post(`/mechanics/jobs/${id}/reject`);
      navigate('/');
    } finally {
      setBusy(false);
    }
  }

  async function advanceStatus(next: string) {
    setBusy(true);
    setError('');
    try {
      await api.patch(`/mechanics/jobs/${id}/status`, { status: next });
      queryClient.invalidateQueries({ queryKey: ['job', id] });
    } catch (err: any) {
      setError(err?.response?.data?.error ?? 'Could not update status.');
    } finally {
      setBusy(false);
    }
  }

  async function submitInspection() {
    setBusy(true);
    setError('');
    try {
      await api.post(`/mechanics/jobs/${id}/inspection-report`, { findings });
      setShowInspection(false);
      await advanceStatus('INSPECTION_COMPLETED');
    } catch (err: any) {
      setError(err?.response?.data?.error ?? 'Could not submit the report.');
    } finally {
      setBusy(false);
    }
  }

  async function completeWithOtp() {
    setBusy(true);
    setError('');
    try {
      await api.post(`/mechanics/jobs/${id}/complete`, { code: otpCode });
      queryClient.invalidateQueries({ queryKey: ['job', id] });
      queryClient.invalidateQueries({ queryKey: ['jobs'] });
    } catch (err: any) {
      setError(err?.response?.data?.error ?? 'Incorrect code.');
    } finally {
      setBusy(false);
    }
  }

  if (isLoading || !job) {
    return <div className="px-5 pt-6"><div className="animate-pulse h-40 glass-card" /></div>;
  }

  const nextStep = NEXT_STATUS[job.status];

  return (
    <div className="px-5 pt-6 pb-10">
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => navigate(-1)} className="w-9 h-9 rounded-xl glass-card flex items-center justify-center">
          <ChevronLeft size={18} />
        </button>
        <div>
          <h1 className="font-display font-bold text-lg">{job.service.name}</h1>
          <p className="text-xs text-slate-500">{STATUS_LABELS[job.status]}</p>
        </div>
      </div>

      <div className="space-y-4">
        <Card className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-volt-gradient-soft flex items-center justify-center overflow-hidden">
            {job.customer.profilePictureUrl ? (
              <img src={job.customer.profilePictureUrl} className="w-full h-full object-cover" />
            ) : (
              <span className="font-display font-bold text-volt">{job.customer.name.charAt(0)}</span>
            )}
          </div>
          <div className="flex-1">
            <p className="font-semibold text-sm">{job.customer.name}</p>
            <p className="text-xs text-slate-500">{job.address}</p>
          </div>
          <a href={`tel:${job.customer.phone}`} className="w-9 h-9 rounded-xl bg-charge/10 flex items-center justify-center">
            <Phone size={16} className="text-charge-600" />
          </a>
          {job.status !== 'ASSIGNED' && (
            <button onClick={() => setShowChat(true)} className="w-9 h-9 rounded-xl bg-volt/10 flex items-center justify-center">
              <MessageCircle size={16} className="text-volt" />
            </button>
          )}
          <a
            href={`https://www.openstreetmap.org/?mlat=${job.latitude}&mlon=${job.longitude}#map=16/${job.latitude}/${job.longitude}`}
            target="_blank"
            rel="noreferrer"
            className="w-9 h-9 rounded-xl bg-signal-amber/10 flex items-center justify-center"
          >
            <Navigation size={16} className="text-signal-amber" />
          </a>
        </Card>

        {job.description && (
          <Card>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5">Description</p>
            <p className="text-sm">{job.description}</p>
          </Card>
        )}

        {job.photoUrls.length > 0 && (
          <div className="flex gap-2 flex-wrap">
            {job.photoUrls.map((url, i) => (
              <img key={i} src={url} className="w-20 h-20 rounded-xl object-cover" />
            ))}
          </div>
        )}

        {error && <p className="text-sm text-signal-red">{error}</p>}

        {/* ASSIGNED — accept/reject */}
        {job.status === 'ASSIGNED' && (
          <div className="flex gap-3">
            <Button variant="secondary" className="flex-1" onClick={reject} isLoading={busy}>
              <X size={16} /> Reject
            </Button>
            <Button className="flex-1" onClick={accept} isLoading={busy}>
              <Check size={16} /> Accept — {job.service.coinCost} coins
            </Button>
          </div>
        )}

        {/* Ordered status progression */}
        {nextStep && (
          <Button className="w-full" onClick={() => advanceStatus(nextStep.next)} isLoading={busy}>
            {nextStep.label}
          </Button>
        )}

        {/* Inspection findings entry, triggered right before marking inspection complete */}
        {job.status === 'INSPECTION_STARTED' && !showInspection && (
          <Button variant="secondary" className="w-full" onClick={() => setShowInspection(true)}>
            Add inspection findings first
          </Button>
        )}
        {showInspection && (
          <Card>
            <p className="text-sm font-semibold mb-2">Inspection findings</p>
            <textarea
              className="input-field min-h-28 resize-none mb-3"
              placeholder="Battery health, motor condition, charging system, recommendations…"
              value={findings}
              onChange={(e) => setFindings(e.target.value)}
            />
            <Button className="w-full" onClick={submitInspection} isLoading={busy}>
              Save report & mark complete
            </Button>
          </Card>
        )}

        {/* OTP completion */}
        {job.status === 'WAITING_OTP' && (
          <Card>
            <p className="text-sm font-semibold mb-1">Enter completion code</p>
            <p className="text-xs text-slate-500 mb-3">Ask the customer for the 6-digit code sent to their phone.</p>
            <input
              className="input-field text-center font-mono tracking-[0.5em] mb-3"
              maxLength={6}
              inputMode="numeric"
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value)}
            />
            <Button className="w-full" onClick={completeWithOtp} isLoading={busy}>
              Confirm completion
            </Button>
          </Card>
        )}

        {job.status === 'COMPLETED' && (
          <div className="text-center py-4">
            <p className="font-semibold text-charge-600">Job completed ⚡</p>
          </div>
        )}
      </div>

      {showChat && <ChatPanel requestId={job.id} onClose={() => setShowChat(false)} />}
    </div>
  );
}
