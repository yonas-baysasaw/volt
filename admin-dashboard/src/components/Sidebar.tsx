import { NavLink } from 'react-router-dom';
import { LayoutDashboard, ListChecks, UserCheck, Tag, Sun, Moon, LogOut, Zap } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { useTheme } from '@/lib/theme';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/queue', label: 'Request Queue', icon: ListChecks },
  { to: '/mechanics', label: 'Mechanic Approvals', icon: UserCheck },
  { to: '/promo-codes', label: 'Promo Codes', icon: Tag },
];

export function Sidebar() {
  const { user, logout } = useAuth();
  const { theme, toggle } = useTheme();

  return (
    <aside className="w-64 flex-shrink-0 h-screen sticky top-0 flex flex-col border-r border-porcelain-line dark:border-circuit-line p-5">
      <div className="flex items-center gap-2 mb-8">
        <div className="w-9 h-9 rounded-2xl bg-volt-gradient flex items-center justify-center">
          <Zap size={16} className="text-white" fill="white" />
        </div>
        <div>
          <p className="font-display font-bold leading-tight">Volt</p>
          <p className="text-[10px] text-slate-500 leading-tight">Admin</p>
        </div>
      </div>

      <nav className="flex-1 space-y-1">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-sm font-medium transition-colors ${
                isActive ? 'bg-volt/10 text-volt' : 'text-slate-500 hover:bg-circuit/5 dark:hover:bg-porcelain/5'
              }`
            }
          >
            <Icon size={17} />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="space-y-1">
        <button
          onClick={toggle}
          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-sm font-medium text-slate-500 hover:bg-circuit/5 dark:hover:bg-porcelain/5"
        >
          {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
          {theme === 'dark' ? 'Light mode' : 'Dark mode'}
        </button>
        <div className="px-3.5 py-2 text-xs text-slate-500 truncate">{user?.name}</div>
        <button
          onClick={logout}
          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-sm font-medium text-signal-red hover:bg-signal-red/5"
        >
          <LogOut size={17} /> Sign out
        </button>
      </div>
    </aside>
  );
}
