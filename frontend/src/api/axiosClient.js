import axios from 'axios';
import { getToken } from '../utils/session';

// Backend origin (no trailing slash), e.g. http://localhost:5000
export const API_ORIGIN = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/+$/, '');

// One shared Axios instance for the whole app.
const api = axios.create({
  baseURL: `${API_ORIGIN}/api/v1`,
  timeout: 15000,
});

// Request interceptor: attach "Authorization: Bearer <jwt>" when we have a token.
api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// The AuthProvider registers what to do when the server says the session is invalid.
let onUnauthorized = null;
export const setUnauthorizedHandler = (handler) => {
  onUnauthorized = handler;
};

// Response interceptor: a 401 on a protected call means the token is missing/invalid/expired.
// (A 401 from /user/login just means wrong credentials, so it is left to the login form.)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || '';
    const isAuthCall = url.includes('/user/login') || url.includes('/user/signup');
    if (status === 401 && !isAuthCall && onUnauthorized) {
      onUnauthorized(error.response?.data?.message);
    }
    return Promise.reject(error);
  }
);

// Turns a stored path like "/uploads/abc.png" into a full URL for <img src>.
export const pictureUrl = (path) => {
  if (!path) return null;
  if (/^https?:\/\//i.test(path)) return path;
  return `${API_ORIGIN}${path.startsWith('/') ? '' : '/'}${path}`;
};

export default api;
