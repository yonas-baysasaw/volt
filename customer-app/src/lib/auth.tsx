import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { api, setAccessToken, getAccessToken } from './api';
import type { User } from './types';

interface AuthState {
  user: User | null;
  isLoading: boolean;
  login: (phone: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  setUser: (u: User | null) => void;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // On first load, try to silently refresh — if a valid session cookie
    // exists we get a new access token without forcing a re-login.
    async function bootstrap() {
      try {
        if (!getAccessToken()) {
          const res = await api.post('/auth/refresh');
          setAccessToken(res.data.accessToken);
        }
        // We don't have a "me" endpoint yet, so the user profile is
        // populated by the login call and persisted client-side.
        const cached = localStorage.getItem('volt_user');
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
      localStorage.removeItem('volt_user');
    }
    window.addEventListener('volt:session-expired', handleSessionExpired);
    return () => window.removeEventListener('volt:session-expired', handleSessionExpired);
  }, []);

  async function login(phone: string, password: string) {
    const res = await api.post('/auth/login', { phone, password });
    if (res.data.user.role !== 'CUSTOMER') {
      throw new Error('This app is for customers only. Use the Volt mechanic or admin app instead.');
    }
    setAccessToken(res.data.accessToken);
    setUser(res.data.user);
    localStorage.setItem('volt_user', JSON.stringify(res.data.user));
  }

  async function logout() {
    try {
      await api.post('/auth/logout');
    } finally {
      setAccessToken(null);
      localStorage.removeItem('volt_user');
      setUser(null);
    }
  }

  function updateUser(u: User | null) {
    setUser(u);
    if (u) localStorage.setItem('volt_user', JSON.stringify(u));
    else localStorage.removeItem('volt_user');
  }

  return (
    <AuthContext.Provider value={{ user, isLoading, login, logout, setUser: updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
