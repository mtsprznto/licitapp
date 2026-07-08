import axios, { type AxiosRequestConfig } from 'axios';

const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000/v1';

export const apiClient = axios.create({
  baseURL: BASE_URL,
  withCredentials: true,
});

// ─── Token helpers ────────────────────────────────────────────────────────────

function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('accessToken');
}

function setToken(token: string): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem('accessToken', token);
}

function clearToken(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem('accessToken');
  localStorage.removeItem('licitapp-auth');
}

// Decodifica exp del JWT en cliente (sin verificar firma — solo para timing)
function getTokenExp(token: string): number | null {
  try {
    const payload = token.split('.')[1];
    if (!payload) return null;
    const decoded = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')));
    return typeof decoded.exp === 'number' ? decoded.exp : null;
  } catch {
    return null;
  }
}

// True si el token expira en menos de marginSeconds (default: 5 min antes)
function isExpiringSoon(token: string, marginSeconds = 300): boolean {
  const exp = getTokenExp(token);
  if (!exp) return true;
  return exp - Math.floor(Date.now() / 1000) < marginSeconds;
}

// ─── Refresh sin race condition ───────────────────────────────────────────────
// Si llegan 5 requests simultáneas con token expirado, solo se hace UN refresh.

let refreshPromise: Promise<string> | null = null;

async function doRefresh(): Promise<string> {
  if (refreshPromise) return refreshPromise;

  refreshPromise = axios
    .post<{ accessToken: string }>(
      `${BASE_URL}/auth/refresh`,
      {},
      { withCredentials: true },
    )
    .then((res) => {
      const token = res.data.accessToken;
      setToken(token);
      return token;
    })
    .finally(() => {
      refreshPromise = null;
    });

  return refreshPromise;
}

// ─── Interceptor REQUEST: adjuntar token + refresh proactivo ─────────────────

apiClient.interceptors.request.use(async (config) => {
  if (typeof window === 'undefined') return config;

  let token = getToken();
  if (!token) return config;

  // Refresh proactivo: renovar ANTES de enviar si falta < 5 min para expirar
  // Con access token de 60 min, esto ocurre alrededor del minuto 55
  if (isExpiringSoon(token)) {
    try {
      token = await doRefresh();
    } catch {
      token = getToken(); // continuar con el actual, response interceptor maneja el 401
    }
  }

  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ─── Interceptor RESPONSE: manejar 401 reactivo (fallback) ───────────────────

apiClient.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config as AxiosRequestConfig & { _retry?: boolean };

    if (error.response?.status === 401 && !original._retry) {
      original._retry = true;
      try {
        const token = await doRefresh();
        if (original.headers) original.headers['Authorization'] = `Bearer ${token}`;
        return apiClient(original);
      } catch {
        // Refresh falló definitivamente → logout limpio
        clearToken();
        if (typeof window !== 'undefined') window.location.replace('/login');
      }
    }

    return Promise.reject(error);
  },
);
