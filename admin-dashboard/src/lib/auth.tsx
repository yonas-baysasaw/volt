import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { api, setAccessToken, getAccessToken } from './api';

export interface AdminUser {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  role: 'CUSTOMER' | 'MECHANIC' | 'ADMIN';
}

interface AuthState {
  user: AdminUser | null;
  isLoading: boolean;
  login: (phone: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function bootstrap() {
      try {
        if (!getAccessToken()) {
          const res = await api.post('/auth/refresh');
          setAccessToken(res.data.accessToken);
        }
        const cached = localStorage.getItem('volt_admin_user');
        if (cached) setUser(JSON.parse(cached));
      } catch {
        setAccessToken(null);
      } finally {
        setIsLoading(false);
      }
    }
    bootstrap();
  }, []);

  useEffect(() => {
    // Fired by the axios interceptor when a refresh attempt fails because the
    // session has genuinely expired — clears user state so the router sends
    // the user to /login via a normal re-render, no page reload needed.
    function handleSessionExpired() {
      setUser(null);
      localStorage.removeItem('volt_admin_user');
    }
    window.addEventListener('volt:session-expired', handleSessionExpired);
    return () => window.removeEventListener('volt:session-expired', handleSessionExpired);
  }, []);

  async function login(phone: string, password: string) {
    const res = await api.post('/auth/login', { phone, password });
    if (res.data.user.role !== 'ADMIN') {
      throw new Error('This dashboard is for Volt administrators only.');
    }
    setAccessToken(res.data.accessToken);
    setUser(res.data.user);
    localStorage.setItem('volt_admin_user', JSON.stringify(res.data.user));
  }

  async function logout() {
    try {
      await api.post('/auth/logout');
    } finally {
      setAccessToken(null);
      localStorage.removeItem('volt_admin_user');
      setUser(null);
    }
  }

  return <AuthContext.Provider value={{ user, isLoading, login, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
