/**
 * KeyManager — handles RSA-OAEP key pair lifecycle.
 *
 * Security model:
 *  - Private key stored as non-exportable CryptoKey in IndexedDB (browser-only)
 *  - Private key NEVER sent to server
 *  - Public key uploaded to server on registration
 *  - Private key is non-exportable; public key is exportable for upload
 *
 * Algorithm: RSA-OAEP with SHA-256, 2048-bit modulus
 * Used for: asymmetric encryption of per-message AES-GCM session keys
 */

import { openDB, type IDBPDatabase } from 'idb';
import { base64ToBuffer } from './utils';
import type { StoredKeyRecord, KeyPair } from '@/types/crypto.types';

const DB_NAME = 'whisperbox_keystore';
const DB_VERSION = 1;
const STORE_NAME = 'keys';

const RSA_ALGORITHM: RsaHashedKeyGenParams = {
  name: 'RSA-OAEP',
  modulusLength: 2048,
  publicExponent: new Uint8Array([0x01, 0x00, 0x01]), // 65537
  hash: 'SHA-256',
};

const RSA_IMPORT_ALGORITHM: RsaHashedImportParams = {
  name: 'RSA-OAEP',
  hash: 'SHA-256',
};

// ─── DB init ──────────────────────────────────────────────────────────────────

async function getDB(): Promise<IDBPDatabase> {
  return openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'userId' });
      }
    },
  });
}

// ─── Key Generation ───────────────────────────────────────────────────────────

async function makePrivateKeyNonExtractable(privateKey: CryptoKey): Promise<CryptoKey> {
  if (!privateKey.extractable) return privateKey;
  const jwk = await crypto.subtle.exportKey('jwk', privateKey);
  return crypto.subtle.importKey('jwk', jwk, RSA_IMPORT_ALGORITHM, false, ['decrypt']);
}

/**
 * Generate a fresh RSA-OAEP key pair.
 * Returns CryptoKey objects (live in-memory).
 */
export async function generateKeyPair(): Promise<KeyPair> {
  const keyPair = await crypto.subtle.generateKey(RSA_ALGORITHM, true, [
    'encrypt',
    'decrypt',
  ]);
  return {
    publicKey: keyPair.publicKey,
    privateKey: keyPair.privateKey,
  };
}

// ─── Export / Import ──────────────────────────────────────────────────────────

/** Import JWK → CryptoKey for public key (for encryption) */
export async function importPublicKey(jwk: JsonWebKey): Promise<CryptoKey> {
  return crypto.subtle.importKey('jwk', jwk, RSA_IMPORT_ALGORITHM, true, ['encrypt']);
}

/** Import JWK → CryptoKey for private key (for decryption) */
export async function importPrivateKey(jwk: JsonWebKey): Promise<CryptoKey> {
  return crypto.subtle.importKey('jwk', jwk, RSA_IMPORT_ALGORITHM, false, ['decrypt']);
}

/** Export public key as SPKI Base64 string (for API upload) */
export async function exportPublicKeyAsBase64(publicKey: CryptoKey): Promise<string> {
  const spki = await crypto.subtle.exportKey('spki', publicKey);
  const bytes = new Uint8Array(spki);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

/** Import public key from Base64 SPKI string (received from API) */
export async function importPublicKeyFromBase64(base64: string): Promise<CryptoKey> {
  const spki = base64ToBuffer(base64);
  return crypto.subtle.importKey('spki', spki, RSA_IMPORT_ALGORITHM, true, ['encrypt']);
}

// ─── IndexedDB Storage ────────────────────────────────────────────────────────

/** Persist key pair to IndexedDB for the given userId */
export async function storeKeyPair(userId: string, keyPair: KeyPair): Promise<void> {
  const db = await getDB();
  const privateKey = await makePrivateKeyNonExtractable(keyPair.privateKey);
  const publicKeyJWK = await crypto.subtle.exportKey('jwk', keyPair.publicKey);
  const record: StoredKeyRecord = {
    userId,
    publicKeyJWK,
    privateKey,
    createdAt: new Date().toISOString(),
  };
  await db.put(STORE_NAME, record);
}

/** Load key pair from IndexedDB for the given userId */
export async function loadKeyPair(userId: string): Promise<KeyPair | null> {
  const db = await getDB();
  const record = (await db.get(STORE_NAME, userId)) as
    | StoredKeyRecord
    | LegacyStoredKeyRecord
    | undefined;
  if (!record) return null;

  if ('privateKey' in record && record.privateKey) {
    const publicKey = await importPublicKey(record.publicKeyJWK);
    return { publicKey, privateKey: record.privateKey };
  }

  if ('privateKeyJWK' in record && record.privateKeyJWK) {
    const [publicKey, privateKey] = await Promise.all([
      importPublicKey(record.publicKeyJWK),
      importPrivateKey(record.privateKeyJWK),
    ]);
    const migrated: StoredKeyRecord = {
      userId: record.userId,
      publicKeyJWK: record.publicKeyJWK,
      privateKey,
      createdAt: record.createdAt ?? new Date().toISOString(),
    };
    await db.put(STORE_NAME, migrated);
    return { publicKey, privateKey };
  }

  return null;
}

/** Check if a key pair exists in IndexedDB for userId */
export async function hasStoredKeyPair(userId: string): Promise<boolean> {
  const db = await getDB();
  const record = (await db.get(STORE_NAME, userId)) as
    | StoredKeyRecord
    | LegacyStoredKeyRecord
    | undefined;
  if (!record) return false;
  if ('privateKey' in record && record.privateKey) return true;
  if ('privateKeyJWK' in record && record.privateKeyJWK) return true;
  return false;
}

/** Delete stored key pair (e.g. on logout — optional policy) */
export async function deleteKeyPair(userId: string): Promise<void> {
  const db = await getDB();
  await db.delete(STORE_NAME, userId);
}

/** Get stored public key JWK for a given user (used to re-upload if needed) */
export async function getStoredPublicKeyJWK(userId: string): Promise<JsonWebKey | null> {
  const db = await getDB();
  const record = (await db.get(STORE_NAME, userId)) as
    | StoredKeyRecord
    | LegacyStoredKeyRecord
    | undefined;
  return record?.publicKeyJWK ?? null;
}

interface LegacyStoredKeyRecord {
  userId: string;
  privateKeyJWK: JsonWebKey;
  publicKeyJWK: JsonWebKey;
  createdAt?: string;
}
