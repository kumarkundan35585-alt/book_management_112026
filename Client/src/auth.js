import axios from 'axios';

export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001';

export function getAuth() {
  try {
    const raw = localStorage.getItem('book_auth');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setAuth(data) {
  localStorage.setItem('book_auth', JSON.stringify(data));
}

export function clearAuth() {
  localStorage.removeItem('book_auth');
}

export function authHeaders() {
  const auth = getAuth();
  return auth?.token ? { Authorization: `Bearer ${auth.token}` } : {};
}

export const api = axios.create({ baseURL: API_URL });

api.interceptors.request.use((config) => {
  const headers = authHeaders();
  if (headers.Authorization) {
    config.headers.Authorization = headers.Authorization;
  }
  return config;
});