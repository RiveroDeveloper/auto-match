import axios from 'axios';

// Base URL unificada para toda la aplicación
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/car-store/api/v1/';
// La autenticación vive fuera de /api/v1/
export const AUTH_BASE_URL = API_BASE_URL.replace(/\/api\/v1\/?$/, '');

const api = axios.create({ baseURL: API_BASE_URL, timeout: 20000 });

export const tokens = {
  get access() { return localStorage.getItem('accessToken'); },
  get refresh() { return localStorage.getItem('refreshToken'); },
  save({ access, refresh }) {
    localStorage.setItem('accessToken', access);
    if (refresh) localStorage.setItem('refreshToken', refresh);
  },
  clear() { ['accessToken', 'refreshToken', 'userEmail'].forEach((k) => localStorage.removeItem(k)); },
};

api.interceptors.request.use((config) => {
  if (tokens.access) config.headers.Authorization = `Bearer ${tokens.access}`;
  config.headers['Accept-Language'] = document.documentElement.lang || 'es';
  return config;
});

// Una sola renovación a la vez, aunque fallen varias peticiones juntas
let renewing = null;
const renew = () => {
  renewing ??= axios.post(`${AUTH_BASE_URL}/api/token/refresh/`, { refresh: tokens.refresh })
    .then(({ data }) => tokens.save(data))
    .finally(() => { renewing = null; });
  return renewing;
};

// El token dura una hora: al vencer se renueva y se repite la petición
api.interceptors.response.use(undefined, async (error) => {
  const { config, response } = error;
  if (response?.status !== 401 || !config || config.retried || !tokens.access) throw error;
  config.retried = true;
  try {
    if (config.headers.Authorization === `Bearer ${tokens.access}`) {
      if (!tokens.refresh) throw error;
      await renew();
    }
  } catch (e) {
    // sin conexión no se cierra la sesión; solo si el servidor la rechaza
    if (e === error || e.response) {
      tokens.clear();
      window.dispatchEvent(new Event('session-expired'));
      delete config.headers.Authorization;
      if (config.method === 'get') return api(config); // lo público sigue disponible
    }
    throw error;
  }
  return api(config);
});

export default api;
