import { api } from './axiosInstance';
import type { AuthResponse, LoginPayload, RegisterRequest, UserProfile } from '@/types/auth.types';

/**
 * Register a new user with client-generated key material.
 */
export async function register(payload: RegisterRequest): Promise<AuthResponse> {
  const { data } = await api.post<AuthResponseApi>('/auth/register', payload);
  return mapAuthResponse(data);
}

/**
 * Login with credentials.
 * Returns access + refresh tokens and the full user profile.
 */
export async function login(payload: LoginPayload): Promise<AuthResponse> {
  const { data } = await api.post<AuthResponseApi>('/auth/login', payload);
  return mapAuthResponse(data);
}

/**
 * Get current authenticated user profile.
 */
export async function getMe(): Promise<UserProfile> {
  const { data } = await api.get<UserProfileApi>('/auth/me');
  return mapUserProfile(data);
}

// ─── API mapping helpers ────────────────────────────────────────────────────

interface UserProfileApi {
  id: string;
  username: string;
  display_name: string;
  public_key: string;
  wrapped_private_key: string;
  pbkdf2_salt: string;
  created_at: string;
}

interface AuthResponseApi {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
  user: UserProfileApi;
}

function mapUserProfile(user: UserProfileApi): UserProfile {
  return {
    id: user.id,
    username: user.username,
    displayName: user.display_name,
    publicKey: user.public_key,
    wrappedPrivateKey: user.wrapped_private_key,
    pbkdf2Salt: user.pbkdf2_salt,
    createdAt: user.created_at,
  };
}

function mapAuthResponse(response: AuthResponseApi): AuthResponse {
  return {
    accessToken: response.access_token,
    refreshToken: response.refresh_token,
    tokenType: response.token_type,
    expiresIn: response.expires_in,
    user: mapUserProfile(response.user),
  };
}
