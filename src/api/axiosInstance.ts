/**
 * Axios instance configured for WhisperBox API.
 * JWT token is injected automatically via request interceptor.
 * 401 responses trigger automatic logout.
 */

import axios, { type AxiosError } from 'axios';

const BASE_URL = 'https://whisperbox.koyeb.app';

export const api = axios.create({
  baseURL: BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10_000,
});

// ─── Request Interceptor: inject JWT ─────────────────────────────────────────

api.interceptors.request.use((config) => {
  const accessToken = getAccessToken();
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

// ─── Response Interceptor: handle 401 ────────────────────────────────────────

api.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (error.response?.status === 401) {
      clearTokens();
      // Dispatch a custom event so authStore can react
      window.dispatchEvent(new CustomEvent('whisperbox:unauthorized'));
    }
    return Promise.reject(error);
  },
);

// ─── Token helpers (session storage — not localStorage for security) ──────────

const ACCESS_TOKEN_KEY = 'wb_access_token';
const REFRESH_TOKEN_KEY = 'wb_refresh_token';

export function storeTokens(accessToken: string, refreshToken: string): void {
  // sessionStorage: cleared when tab closes, safer than localStorage
  sessionStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
  sessionStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
}

export function getAccessToken(): string | null {
  return sessionStorage.getItem(ACCESS_TOKEN_KEY);
}

export function getRefreshToken(): string | null {
  return sessionStorage.getItem(REFRESH_TOKEN_KEY);
}

export function clearTokens(): void {
  sessionStorage.removeItem(ACCESS_TOKEN_KEY);
  sessionStorage.removeItem(REFRESH_TOKEN_KEY);
}
