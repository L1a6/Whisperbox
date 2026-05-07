/**
 * Encryption module — Hybrid E2EE
 *
 * Flow:
 *  1. Generate ephemeral AES-GCM-256 session key
 *  2. Encrypt plaintext with session key + random 12-byte IV
 *  3. Encrypt session key with recipient's RSA-OAEP-2048 public key
 *  4. Encrypt session key with sender's RSA-OAEP-2048 public key (self copy)
 *  5. Return { ciphertext, encryptedKey, encryptedKeyForSelf, iv } all as Base64
 *
 * Why hybrid?
 *  - RSA can only encrypt small amounts of data (limited by key size)
 *  - AES-GCM is fast and authenticated (prevents tampering)
 *  - Combining them gives us the best of both worlds
 */

import { bufferToBase64, randomBytes, stringToBuffer } from './utils';
import type { EncryptedBundle } from '@/types/crypto.types';

const AES_ALGORITHM = 'AES-GCM';
const AES_KEY_LENGTH = 256;
const IV_LENGTH = 12; // 96-bit IV — recommended for AES-GCM

// ─── AES-GCM Session Key ─────────────────────────────────────────────────────

/** Generate a fresh ephemeral AES-GCM-256 key */
async function generateSessionKey(): Promise<CryptoKey> {
  return crypto.subtle.generateKey(
    { name: AES_ALGORITHM, length: AES_KEY_LENGTH },
    true, // extractable so we can wrap it with RSA
    ['encrypt', 'decrypt'],
  );
}

/** Export AES key to raw bytes */
async function exportSessionKey(key: CryptoKey): Promise<ArrayBuffer> {
  return crypto.subtle.exportKey('raw', key);
}

// ─── Core Encrypt ─────────────────────────────────────────────────────────────

/**
 * Encrypt a plaintext string for a recipient.
 *
 * @param plaintext    - The message to encrypt
 * @param recipientPublicKey - Recipient's RSA-OAEP CryptoKey (fetched from server)
 * @param senderPublicKey - Sender's RSA-OAEP CryptoKey (own public key)
 * @returns EncryptedBundle with base64-encoded fields safe to send to server
 */
export async function encryptMessage(
  plaintext: string,
  recipientPublicKey: CryptoKey,
  senderPublicKey: CryptoKey,
): Promise<EncryptedBundle> {
  // 1. Generate ephemeral session key
  const sessionKey = await generateSessionKey();

  // 2. Generate random IV (12 bytes for AES-GCM)
  const iv = randomBytes(IV_LENGTH);

  // 3. Encrypt message with AES-GCM
  const ciphertext = await crypto.subtle.encrypt(
    { name: AES_ALGORITHM, iv },
    sessionKey,
    stringToBuffer(plaintext),
  );

  // 4. Export session key to raw bytes
  const rawSessionKey = await exportSessionKey(sessionKey);

  // 5. Encrypt session key with recipient's RSA-OAEP public key
  const encryptedSessionKey = await crypto.subtle.encrypt(
    { name: 'RSA-OAEP' },
    recipientPublicKey,
    rawSessionKey,
  );

  const encryptedSessionKeyForSelf = await crypto.subtle.encrypt(
    { name: 'RSA-OAEP' },
    senderPublicKey,
    rawSessionKey,
  );

  return {
    ciphertext: bufferToBase64(ciphertext),
    iv: bufferToBase64(iv.buffer),
    encryptedKey: bufferToBase64(encryptedSessionKey),
    encryptedKeyForSelf: bufferToBase64(encryptedSessionKeyForSelf),
  };
}
