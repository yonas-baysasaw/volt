import { useNavigate } from 'react-router-dom';
import { LogOut, ChevronRight, Sun, Moon, HelpCircle, MapPin, Bell } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { useTheme } from '@/lib/theme';
import { Card } from '@/components/ui';

export default function Profile() {
  const { user, logout } = useAuth();
  const { theme, toggle } = useTheme();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate('/login');
  }

  return (
    <div className="px-5 pt-8">
      <h1 className="font-display font-bold text-2xl mb-6">Profile</h1>

      <Card className="flex items-center gap-4 mb-6">
        <div className="w-14 h-14 rounded-2xl bg-volt-gradient-soft flex items-center justify-center overflow-hidden">
          {user?.profilePictureUrl ? (
            <img src={user.profilePictureUrl} className="w-full h-full object-cover" />
          ) : (
            <span className="font-display font-bold text-xl text-volt">{user?.name?.charAt(0)}</span>
          )}
        </div>
        <div>
          <p className="font-semibold">{user?.name}</p>
          <p className="text-sm text-slate-500">{user?.phone}</p>
        </div>
      </Card>

      <div className="space-y-2">
        <MenuRow icon={<MapPin size={16} />} label="Saved locations" onClick={() => {}} />
        <MenuRow icon={<Bell size={16} />} label="Notifications" onClick={() => {}} />
        <MenuRow icon={<HelpCircle size={16} />} label="Support" onClick={() => {}} />
        <button onClick={toggle} className="w-full glass-card p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            <span className="text-sm font-medium">{theme === 'dark' ? 'Light mode' : 'Dark mode'}</span>
          </div>
        </button>
      </div>

      <button
        onClick={handleLogout}
        className="w-full flex items-center justify-center gap-2 text-signal-red font-semibold text-sm py-4 mt-6"
      >
        <LogOut size={16} /> Sign out
      </button>
    </div>
  );
}

function MenuRow({ icon, label, onClick }: { icon: React.ReactNode; label: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="w-full glass-card p-4 flex items-center justify-between">
      <div className="flex items-center gap-3">
        {icon}
        <span className="text-sm font-medium">{label}</span>
      </div>
      <ChevronRight size={16} className="text-slate-400" />
    </button>
  );
}
