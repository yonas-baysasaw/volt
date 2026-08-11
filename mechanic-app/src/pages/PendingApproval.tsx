import { Clock, XCircle, LogOut } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { Button } from '@/components/ui';

export default function PendingApproval({ status }: { status: string }) {
  const { logout } = useAuth();
  const rejected = status === 'REJECTED' || status === 'SUSPENDED';

  return (
    <div className="min-h-screen flex flex-col items-center justify-center text-center px-8 max-w-md mx-auto">
      <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mb-5 ${rejected ? 'bg-signal-red/10' : 'bg-signal-amber/10'}`}>
        {rejected ? <XCircle size={28} className="text-signal-red" /> : <Clock size={28} className="text-signal-amber" />}
      </div>
      <h1 className="font-display font-bold text-xl mb-2">
        {rejected ? 'Application not approved' : 'Application under review'}
      </h1>
      <p className="text-sm text-slate-500 mb-8">
        {rejected
          ? 'Your mechanic application was not approved. Contact Volt support for details.'
          : "Volt's team is reviewing your documents. You'll be notified as soon as you're approved to start accepting jobs."}
      </p>
      <Button variant="secondary" onClick={logout}>
        <LogOut size={14} /> Sign out
      </Button>
    </div>
  );
}
