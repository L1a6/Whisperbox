/**
 * Decryption module — Hybrid E2EE (reverse of encryption)
 *
 * Flow:
 *  1. Decrypt encryptedKey with own RSA-OAEP private key → raw AES session key
 *  2. Import raw bytes → AES-GCM CryptoKey
 *  3. Decrypt ciphertext with session key + IV → plaintext
 *
 * All errors are caught and return a typed DecryptionError.
 * The UI should NEVER crash on decryption failure — show a visual indicator instead.
 */

import { base64ToBuffer, bufferToString } from './utils';

export type DecryptionResult =
  | { success: true; plaintext: string }
  | { success: false; error: DecryptionError };

export type DecryptionError =
  | 'WRONG_KEY'         // Private key doesn't match encrypted key
  | 'TAMPERED'          // AES-GCM authentication tag failed (message tampered)
  | 'CORRUPT_DATA'      // Base64 decode or format error
  | 'UNKNOWN';          // Unexpected error

const AES_ALGORITHM = 'AES-GCM';

/** Import raw AES key bytes → CryptoKey */
async function importSessionKey(rawKey: ArrayBuffer): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    rawKey,
    { name: AES_ALGORITHM, length: 256 },
    false, // non-extractable after import
    ['decrypt'],
  );
}

/**
 * Decrypt a message bundle.
 *
 * @param ciphertext       - Base64 AES-GCM ciphertext
 * @param encryptedKey     - Base64 RSA-OAEP encrypted AES key
 * @param iv               - Base64 AES-GCM IV
 * @param privateKey       - Own RSA-OAEP private key (from IndexedDB)
 */
export async function decryptMessage(
  ciphertext: string,
  encryptedKey: string,
  iv: string,
  privateKey: CryptoKey,
): Promise<DecryptionResult> {
  try {
    // 1. Decode base64 inputs
    const encryptedKeyBuffer = base64ToBuffer(encryptedKey);
    const ciphertextBuffer = base64ToBuffer(ciphertext);
    const ivBuffer = base64ToBuffer(iv);

    // 2. Decrypt the session key using own RSA private key
    let rawSessionKey: ArrayBuffer;
    try {
      rawSessionKey = await crypto.subtle.decrypt(
        { name: 'RSA-OAEP' },
        privateKey,
        encryptedKeyBuffer,
      );
    } catch {
      return { success: false, error: 'WRONG_KEY' };
    }

    // 3. Import raw bytes as AES-GCM key
    const sessionKey = await importSessionKey(rawSessionKey);

    // 4. Decrypt the ciphertext
    let plaintextBuffer: ArrayBuffer;
    try {
      plaintextBuffer = await crypto.subtle.decrypt(
        { name: AES_ALGORITHM, iv: ivBuffer },
        sessionKey,
        ciphertextBuffer,
      );
    } catch {
      // AES-GCM auth tag failure = message was tampered with
      return { success: false, error: 'TAMPERED' };
    }

    // 5. Decode UTF-8
    const plaintext = bufferToString(plaintextBuffer);
    return { success: true, plaintext };
  } catch {
    return { success: false, error: 'UNKNOWN' };
  }
}

/** Human-readable error messages for UI display */
export function getDecryptionErrorMessage(error: DecryptionError): string {
  switch (error) {
    case 'WRONG_KEY':
      return 'This message was not encrypted for you.';
    case 'TAMPERED':
      return 'Message integrity check failed. This message may have been tampered with.';
    case 'CORRUPT_DATA':
      return 'Message data is corrupt and cannot be decrypted.';
    case 'UNKNOWN':
      return 'Decryption failed due to an unknown error.';
  }
}
