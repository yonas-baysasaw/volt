import { Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '@/lib/auth';
import { BottomNav } from '@/components/BottomNav';
import Login from '@/pages/Login';
import Register from '@/pages/Register';
import Home from '@/pages/Home';
import NewRequest from '@/pages/NewRequest';
import RequestsList from '@/pages/RequestsList';
import RequestDetail from '@/pages/RequestDetail';
import Rewards from '@/pages/Rewards';
import Profile from '@/pages/Profile';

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
        <Route path="/" element={<Home />} />
        <Route path="/requests/new" element={<NewRequest />} />
        <Route path="/requests" element={<RequestsList />} />
        <Route path="/requests/:id" element={<RequestDetail />} />
        <Route path="/rewards" element={<Rewards />} />
        <Route path="/profile" element={<Profile />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
