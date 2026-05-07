import { create } from 'zustand';
import { isAxiosError } from 'axios';
import {
  storeTokens,
  clearTokens,
  getAccessToken,
  getRefreshToken,
} from '@/api/axiosInstance';
import { login as apiLogin, register as apiRegister, getMe } from '@/api/auth.api';
import {
  generateKeyPair,
  storeKeyPair,
  hasStoredKeyPair,
  exportPublicKeyAsBase64,
  importPublicKeyFromBase64,
} from '@/crypto/keyManager';
import {
  base64ToSalt,
  deriveWrappingKey,
  generateSalt,
  saltToBase64,
  unwrapPrivateKey,
  wrapPrivateKey,
} from '@/crypto/wrapping';
import type { UserProfile, LoginPayload, RegisterPayload } from '@/types/auth.types';

interface AuthState {
  user: UserProfile | null;
  accessToken: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;

  login: (payload: LoginPayload) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  logout: () => void;
  clearError: () => void;
  hydrateFromSession: () => Promise<boolean>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  accessToken: null,
  refreshToken: null,
  isAuthenticated: false,
  isLoading: false,
  error: null,

  /**
   * Login flow:
   * 1. Authenticate with API
   * 2. Store access + refresh tokens in sessionStorage
   * 3. Unwrap RSA private key with password (PBKDF2 + AES-KW)
   * 4. Store key pair in IndexedDB
   */
  login: async (payload) => {
    set({ isLoading: true, error: null });
    try {
      const response = await apiLogin(payload);
      storeTokens(response.accessToken, response.refreshToken);

      await restoreKeyPair(response.user, payload.password);
      set({
        user: response.user,
        accessToken: response.accessToken,
        refreshToken: response.refreshToken,
        isAuthenticated: true,
        isLoading: false,
      });
    } catch (err: unknown) {
      const message = extractErrorMessage(err) ?? 'Login failed. Check your credentials.';
      set({ isLoading: false, error: message });
      throw err;
    }
  },

  /**
   * Register flow:
   * 1. Generate RSA-OAEP key pair
   * 2. Wrap private key with password-derived AES-KW key
   * 3. Register account with API (includes key material)
   * 4. Store tokens and key pair locally
   */
  register: async (payload) => {
    set({ isLoading: true, error: null });
    try {
      const keyPair = await generateKeyPair();
      const salt = generateSalt();
      const wrappingKey = await deriveWrappingKey(payload.password, salt);
      const wrappedPrivateKey = await wrapPrivateKey(keyPair.privateKey, wrappingKey);
      const publicKeyBase64 = await exportPublicKeyAsBase64(keyPair.publicKey);

      const response = await apiRegister({
        username: payload.username.trim(),
        display_name: (payload.displayName ?? payload.username).trim(),
        password: payload.password,
        public_key: publicKeyBase64,
        wrapped_private_key: wrappedPrivateKey,
        pbkdf2_salt: saltToBase64(salt),
      });

      storeTokens(response.accessToken, response.refreshToken);
      set({
        user: response.user,
        accessToken: response.accessToken,
        refreshToken: response.refreshToken,
        isAuthenticated: true,
      });

      await storeKeyPair(response.user.id, keyPair);
      set({ isLoading: false });
    } catch (err: unknown) {
      clearTokens();
      const message = extractErrorMessage(err) ?? 'Registration failed. Please try again.';
      set({
        isLoading: false,
        error: message,
        isAuthenticated: false,
        user: null,
        accessToken: null,
        refreshToken: null,
      });
      throw err;
    }
  },

  logout: () => {
    clearTokens();
    // NOTE: We intentionally do NOT delete the private key from IndexedDB on logout.
    // This allows the user to log back in on the same device and retain their keys.
    // A "clear device data" option can be added for explicit key deletion.
    set({
      user: null,
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,
      error: null,
    });
  },

  clearError: () => set({ error: null }),

  /**
   * Hydrate auth state from existing session token.
   * Called on app init to restore session across page refreshes.
   */
  hydrateFromSession: async () => {
    const accessToken = getAccessToken();
    if (!accessToken) return false;

    set({ isLoading: true });
    try {
      const profile = await getMe();
      const keyExists = await hasStoredKeyPair(profile.id);
      if (!keyExists) {
        clearTokens();
        set({ isLoading: false });
        return false;
      }

      set({
        accessToken,
        refreshToken: getRefreshToken(),
        isAuthenticated: true,
        isLoading: false,
        user: profile,
      });
      return true;
    } catch {
      clearTokens();
      set({ isLoading: false, user: null, accessToken: null, refreshToken: null });
      return false;
    }
  },
}));

// ─── Helpers ─────────────────────────────────────────────────────────────────

function extractErrorMessage(err: unknown): string | null {
  if (isAxiosError(err)) {
    if (err.code === 'ECONNABORTED') {
      return 'Request timed out. Please try again.';
    }
    if (!err.response) {
      return 'Network error. Please check your connection.';
    }

    const data = err.response.data as
      | {
          message?: string;
          detail?: string | Array<{ msg?: string; message?: string }> | { message?: string };
          error?: string;
          errors?: Array<{ msg?: string; message?: string }>;
        }
      | string
      | undefined;

    if (typeof data === 'string') return data;
    if (data) {
      if (typeof data.message === 'string') return data.message;
      if (typeof data.error === 'string') return data.error;
      if (typeof data.detail === 'string') return data.detail;
      if (data.detail && typeof data.detail === 'object' && 'message' in data.detail) {
        const message = (data.detail as { message?: string }).message;
        if (typeof message === 'string') return message;
      }
      if (Array.isArray(data.detail) && data.detail.length > 0) {
        return data.detail[0]?.msg ?? data.detail[0]?.message ?? null;
      }
      if (Array.isArray(data.errors) && data.errors.length > 0) {
        return data.errors[0]?.msg ?? data.errors[0]?.message ?? null;
      }
    }
  }

  if (err instanceof Error && err.message) return err.message;
  return null;
}

async function restoreKeyPair(user: UserProfile, password: string): Promise<void> {
  const salt = base64ToSalt(user.pbkdf2Salt);
  const wrappingKey = await deriveWrappingKey(password, salt);
  const privateKey = await unwrapPrivateKey(user.wrappedPrivateKey, wrappingKey);
  const publicKey = await importPublicKeyFromBase64(user.publicKey);
  await storeKeyPair(user.id, { publicKey, privateKey });
}

// Listen for unauthorized events from axios interceptor
window.addEventListener('whisperbox:unauthorized', () => {
  useAuthStore.getState().logout();
});
