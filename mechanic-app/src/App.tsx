import { Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '@/lib/auth';
import { BottomNav } from '@/components/BottomNav';
import Login from '@/pages/Login';
import Register from '@/pages/Register';
import Offers from '@/pages/Offers';
import Jobs from '@/pages/Jobs';
import JobDetail from '@/pages/JobDetail';
import Wallet from '@/pages/Wallet';
import Profile from '@/pages/Profile';
import PendingApproval from '@/pages/PendingApproval';

function ProtectedLayout() {
  const { user, isLoading } = useAuth();
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-slate-400">
        Loading&hellip;
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  if (user.approvalStatus && user.approvalStatus !== 'APPROVED') return <PendingApproval status={user.approvalStatus} />;

  return (
    <div className="min-h-screen pb-24 max-w-md mx-auto relative">
      <Outlet />
      <BottomNav />
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      <Route element={<ProtectedLayout />}>
        <Route path="/" element={<Offers />} />
        <Route path="/jobs" element={<Jobs />} />
        <Route path="/jobs/:id" element={<JobDetail />} />
        <Route path="/wallet" element={<Wallet />} />
        <Route path="/profile" element={<Profile />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
