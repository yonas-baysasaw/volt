import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronLeft, Phone, MessageCircle, Star, X } from 'lucide-react';
import { api } from '@/lib/api';
import { useSocket } from '@/lib/socket';
import { ServiceRequest } from '@/lib/types';
import { Button, Card, Skeleton } from '@/components/ui';
import { StatusBattery } from '@/components/StatusBattery';
import { ChatPanel } from '@/components/ChatPanel';
import { ReviewModal } from '@/components/ReviewModal';

export default function RequestDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const socketRef = useSocket();
  const [showChat, setShowChat] = useState(false);
  const [showReview, setShowReview] = useState(false);
  const [mechanicLive, setMechanicLive] = useState<{ lat: number; lng: number } | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const { data: request, isLoading } = useQuery({
    queryKey: ['request', id],
    queryFn: async () => (await api.get<ServiceRequest>(`/requests/${id}`)).data,
    enabled: !!id,
  });

  useEffect(() => {
    const socket = socketRef.current;
    if (!socket || !id) return;

    socket.emit('request:join', id);

    const onStatus = () => queryClient.invalidateQueries({ queryKey: ['request', id] });
    const onLocation = (payload: { requestId: string; latitude: number; longitude: number }) => {
      if (payload.requestId === id) setMechanicLive({ lat: payload.latitude, lng: payload.longitude });
    };

    socket.on('request:status', onStatus);
    socket.on('mechanic:location', onLocation);
    return () => {
      socket.off('request:status', onStatus);
      socket.off('mechanic:location', onLocation);
    };
  }, [socketRef, id, queryClient]);

  async function handleCancel() {
    if (!id) return;
    setCancelling(true);
    try {
      await api.post(`/requests/${id}/cancel`, { reason: 'Customer cancelled' });
      queryClient.invalidateQueries({ queryKey: ['request', id] });
    } finally {
      setCancelling(false);
    }
  }

  if (isLoading || !request) {
    return (
      <div className="px-5 pt-6 space-y-3">
        <Skeleton className="h-9 w-9" />
        <Skeleton className="h-32" />
        <Skeleton className="h-24" />
      </div>
    );
  }

  const canCancel = !['COMPLETED', 'CANCELLED', 'REJECTED'].includes(request.status);
  const isConnected = !!request.mechanic;

  return (
    <div className="px-5 pt-6 pb-10">
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => navigate(-1)} className="w-9 h-9 rounded-xl glass-card flex items-center justify-center">
          <ChevronLeft size={18} />
        </button>
        <div>
          <h1 className="font-display font-bold text-lg">{request.service.name}</h1>
          <p className="text-xs text-slate-500">{new Date(request.createdAt).toLocaleString()}</p>
        </div>
      </div>

      <div className="space-y-4">
        <StatusBattery status={request.status} />

        {request.status === 'WAITING_OTP' && (
          <div className="glass-card p-4 border-signal-amber/30 bg-signal-amber/5">
            <p className="text-sm font-semibold text-signal-amber mb-1">Share your completion code</p>
            <p className="text-xs text-slate-500">
              We texted a 6-digit code to your phone. Give it to your mechanic to confirm the job is done.
            </p>
          </div>
        )}

        {isConnected && (
          <Card>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-volt-gradient-soft flex items-center justify-center overflow-hidden">
                {request.mechanic!.user.profilePictureUrl ? (
                  <img src={request.mechanic!.user.profilePictureUrl} className="w-full h-full object-cover" />
                ) : (
                  <span className="font-display font-bold text-volt">{request.mechanic!.user.name.charAt(0)}</span>
                )}
              </div>
              <div className="flex-1">
                <p className="font-semibold text-sm">{request.mechanic!.user.name}</p>
                <div className="flex items-center gap-1 text-xs text-slate-500">
                  <Star size={12} className="fill-signal-amber text-signal-amber" />
                  {request.mechanic!.averageRating.toFixed(1)} · {request.mechanic!.totalJobsCompleted} jobs
                </div>
              </div>
              <a href={`tel:${request.mechanic!.user.phone}`} className="w-9 h-9 rounded-xl bg-charge/10 flex items-center justify-center">
                <Phone size={16} className="text-charge-600" />
              </a>
              <button onClick={() => setShowChat(true)} className="w-9 h-9 rounded-xl bg-volt/10 flex items-center justify-center">
                <MessageCircle size={16} className="text-volt" />
              </button>
            </div>
            {mechanicLive && <p className="text-xs text-slate-500 mt-3">Live location updating…</p>}
          </Card>
        )}

        {request.description && (
          <Card>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5">Description</p>
            <p className="text-sm">{request.description}</p>
          </Card>
        )}

        {request.photoUrls.length > 0 && (
          <div className="flex gap-2 flex-wrap">
            {request.photoUrls.map((url, i) => (
              <img key={i} src={url} className="w-20 h-20 rounded-xl object-cover" />
            ))}
          </div>
        )}

        <Card>
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5">Location</p>
          <p className="text-sm">{request.address}</p>
        </Card>

        {request.status === 'COMPLETED' && (
          <Button className="w-full" onClick={() => setShowReview(true)}>
            Leave a review
          </Button>
        )}

        {canCancel && (
          <button
            onClick={handleCancel}
            disabled={cancelling}
            className="w-full text-center text-sm font-semibold text-signal-red py-3"
          >
            {cancelling ? 'Cancelling…' : 'Cancel request'}
          </button>
        )}
      </div>

      {showChat && request.mechanic && (
        <ChatPanel requestId={request.id} onClose={() => setShowChat(false)} />
      )}

      {showReview && (
        <ReviewModal requestId={request.id} onClose={() => setShowReview(false)} />
      )}
    </div>
  );
}
