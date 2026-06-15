import axios from 'axios';
import { logout } from '../redux/slices/authSlice';

let store;
export const injectStore = (_store) => {
  store = _store;
};

const API_URL = import.meta.env.VITE_API_URL || '/api';

export const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('accessToken');
    if (token) config.headers.Authorization = `Bearer ${token}`;

    // For FormData, remove Content-Type header to let browser set it correctly
    if (config.data instanceof FormData) {
      delete config.headers['Content-Type'];
    }

    return config;
  },
  (err) => Promise.reject(err)
);

api.interceptors.response.use(
  (res) => res,
  async (err) => {
    const original = err.config;
    const isAuthRoute = original.url?.includes('/login') || original.url?.includes('/register');
    
    if (err.response?.status === 401 && !original._retry && !isAuthRoute) {
      original._retry = true;
      try {
        // Proceed directly to attempt a refresh with httpOnly cookies implicitly sent by axios
        const refreshUrl = API_URL.startsWith('http') ? `${API_URL}/auth/refresh` : `${window.location.origin}${API_URL}/auth/refresh`;
        const { data } = await axios.post(refreshUrl, {}, { withCredentials: true });
        localStorage.setItem('accessToken', data.accessToken);
        original.headers.Authorization = `Bearer ${data.accessToken}`;
        return api(original);
      } catch (refreshErr) {
        localStorage.removeItem('accessToken');
        store.dispatch(logout());
        const path = window.location.pathname || '';
        if (path.startsWith('/seller')) window.location.href = '/seller/login';
        else window.location.href = '/login';
      }
    }
    return Promise.reject(err);
  }
);

export default api;
