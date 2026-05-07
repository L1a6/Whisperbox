import { api } from './axiosInstance';
import type { UserPublicInfo } from '@/types/auth.types';

/**
 * Search users by username or display name.
 */
export async function searchUsers(query: string): Promise<UserPublicInfo[]> {
  const { data } = await api.get<UserPublicInfoApi[]>('/users/search', {
    params: { q: query },
  });
  return data.map(mapUserPublicInfo);
}

/**
 * Fetch a user's public key from the server.
 * Used before encrypting a message to that user.
 * @returns Base64-encoded RSA-OAEP public key
 */
export async function getPublicKey(userId: string): Promise<string> {
  const { data } = await api.get<UserPublicKeyApi>(`/users/${userId}/public-key`);
  return data.public_key;
}

interface UserPublicInfoApi {
  id: string;
  username: string;
  display_name: string;
}

interface UserPublicKeyApi {
  public_key: string;
}

function mapUserPublicInfo(user: UserPublicInfoApi): UserPublicInfo {
  return {
    id: user.id,
    username: user.username,
    displayName: user.display_name,
  };
}
