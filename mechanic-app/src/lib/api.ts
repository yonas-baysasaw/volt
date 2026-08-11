import axios from 'axios';

export const API_BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:4000/api';

export const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true, // sends the httpOnly refresh-token cookie
  timeout: 8000, // fail fast instead of hanging forever if the backend is unreachable
  headers: {
    // Lets the backend keep this app's session cookie separate from the other
    // two Volt frontends, since they all share the same backend origin and
    // browser cookies aren't scoped by port.
    'X-Volt-App': 'mechanic',
  },
});

let accessToken: string | null = null;
export function setAccessToken(token: string | null) {
  accessToken = token;
  if (token) localStorage.setItem('volt_access_token', token);
  else localStorage.removeItem('volt_access_token');
}
export function getAccessToken() {
  return accessToken ?? localStorage.getItem('volt_access_token');
}

api.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

let refreshPromise: Promise<string> | null = null;

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    const isRefreshCall = original?.url?.includes('/auth/refresh');

    // Never retry-refresh a request that IS the refresh call itself — doing so
    // recurses into another 401 and (previously) triggered a hard redirect loop
    // that reloaded the whole app forever without ever reaching the login page.
    if (error.response?.status === 401 && !original._retry && !isRefreshCall) {
      original._retry = true;
      try {
        if (!refreshPromise) {
          refreshPromise = api.post('/auth/refresh').then((r) => {
            setAccessToken(r.data.accessToken);
            return r.data.accessToken;
          });
        }
        const newToken = await refreshPromise;
        refreshPromise = null;
        original.headers.Authorization = `Bearer ${newToken}`;
        return api(original);
      } catch {
        refreshPromise = null;
        setAccessToken(null);
        // The session genuinely expired (refresh also failed). Notify
        // AuthProvider via a custom event so it can clear its user state and
        // let React Router navigate to /login — no hard reload, which is
        // what previously caused an infinite reload loop.
        window.dispatchEvent(new Event('volt:session-expired'));
      }
    }
    return Promise.reject(error);
  }
);
