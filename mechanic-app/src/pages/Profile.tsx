import { useNavigate } from 'react-router-dom';
import { LogOut, Star, Briefcase, Sun, Moon, FileText, HelpCircle } from 'lucide-react';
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

      <div className="grid grid-cols-2 gap-3 mb-6">
        <Card className="text-center py-4">
          <Star size={18} className="fill-signal-amber text-signal-amber mx-auto mb-1" />
          <p className="font-display font-bold">—</p>
          <p className="text-xs text-slate-500">Rating</p>
        </Card>
        <Card className="text-center py-4">
          <Briefcase size={18} className="text-volt mx-auto mb-1" />
          <p className="font-display font-bold">—</p>
          <p className="text-xs text-slate-500">Jobs done</p>
        </Card>
      </div>

      <div className="space-y-2">
        <MenuRow icon={<FileText size={16} />} label="My documents" />
        <MenuRow icon={<HelpCircle size={16} />} label="Support" />
        <button onClick={toggle} className="w-full glass-card p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            <span className="text-sm font-medium">{theme === 'dark' ? 'Light mode' : 'Dark mode'}</span>
          </div>
        </button>
      </div>

      <button onClick={handleLogout} className="w-full flex items-center justify-center gap-2 text-signal-red font-semibold text-sm py-4 mt-6">
        <LogOut size={16} /> Sign out
      </button>
    </div>
  );
}

function MenuRow({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <button className="w-full glass-card p-4 flex items-center gap-3">
      {icon}
      <span className="text-sm font-medium">{label}</span>
    </button>
  );
}
