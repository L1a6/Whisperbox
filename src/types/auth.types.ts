export interface UserProfile {
  id: string;
  username: string;
  displayName: string;
  publicKey: string;
  wrappedPrivateKey: string;
  pbkdf2Salt: string;
  createdAt: string;
}

export interface UserPublicInfo {
  id: string;
  username: string;
  displayName: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  expiresIn: number;
  user: UserProfile;
}

export interface LoginPayload {
  username: string;
  password: string;
}

export interface RegisterPayload {
  username: string;
  password: string;
  displayName?: string;
}

export interface RegisterRequest {
  username: string;
  display_name: string;
  password: string;
  public_key: string;
  wrapped_private_key: string;
  pbkdf2_salt: string;
}
