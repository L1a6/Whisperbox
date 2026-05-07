/**
 * Password-based key wrapping helpers (PBKDF2 + AES-KW).
 * Used to protect the RSA private key before sending to the server.
 */

import { base64ToBuffer, bufferToBase64, randomBytes } from './utils';

const SALT_LENGTH = 16; // 128-bit
const PBKDF2_ITERATIONS = 100_000;
const PBKDF2_HASH = 'SHA-256';

const RSA_IMPORT_ALGORITHM: RsaHashedImportParams = {
  name: 'RSA-OAEP',
  hash: 'SHA-256',
};

export function generateSalt(): Uint8Array<ArrayBuffer> {
  return randomBytes(SALT_LENGTH);
}

export function saltToBase64(salt: Uint8Array): string {
  return bufferToBase64(salt.buffer);
}

export function base64ToSalt(saltBase64: string): Uint8Array<ArrayBuffer> {
  return new Uint8Array(base64ToBuffer(saltBase64)) as Uint8Array<ArrayBuffer>;
}

export async function deriveWrappingKey(
  password: string,
  salt: Uint8Array<ArrayBuffer>,
): Promise<CryptoKey> {
  const passwordKey = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveKey'],
  );

  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt,
      iterations: PBKDF2_ITERATIONS,
      hash: PBKDF2_HASH,
    },
    passwordKey,
    { name: 'AES-KW', length: 256 },
    false,
    ['wrapKey', 'unwrapKey'],
  );
}

export async function wrapPrivateKey(
  privateKey: CryptoKey,
  wrappingKey: CryptoKey,
): Promise<string> {
  const wrapped = await crypto.subtle.wrapKey('pkcs8', privateKey, wrappingKey, 'AES-KW');
  return bufferToBase64(wrapped);
}

export async function unwrapPrivateKey(
  wrappedPrivateKeyBase64: string,
  wrappingKey: CryptoKey,
): Promise<CryptoKey> {
  const wrappedBuffer = base64ToBuffer(wrappedPrivateKeyBase64);
  return crypto.subtle.unwrapKey(
    'pkcs8',
    wrappedBuffer,
    wrappingKey,
    'AES-KW',
    RSA_IMPORT_ALGORITHM,
    false,
    ['decrypt'],
  );
}
