export interface Message {
  id: string;
  senderId: string;
  recipientId: string;
  payload: EncryptedPayload;
  delivered?: boolean;
  createdAt: string;
  // Derived client-side after decryption
  plaintext?: string;
  decryptionFailed?: boolean;
}

export interface EncryptedPayload {
  /** Base64 AES-GCM ciphertext */
  ciphertext: string;
  /** Base64 IV (96-bit) */
  iv: string;
  /** Base64 AES key encrypted with recipient's RSA-OAEP public key */
  encryptedKey: string;
  /** Base64 AES key encrypted with sender's RSA-OAEP public key */
  encryptedKeyForSelf: string;
}

export interface SendMessageRequest {
  to: string;
  payload: EncryptedPayload;
}

export interface MessageResponseApi {
  id: string;
  from_user_id: string;
  to_user_id: string;
  payload: EncryptedPayload;
  delivered: boolean;
  created_at: string;
}

export interface ConversationSummaryApi {
  user_id: string;
  display_name: string;
  username: string;
  last_message_at: string | null;
}

export interface ConversationSummary {
  userId: string;
  displayName: string;
  username: string;
  lastMessageAt: string | null;
}
