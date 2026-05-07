export interface KeyPair {
  publicKey: CryptoKey;
  privateKey: CryptoKey;
}

export interface StoredKeyRecord {
  userId: string;
  privateKey: CryptoKey;
  publicKeyJWK: JsonWebKey;
  createdAt: string;
}

export interface EncryptedBundle {
  /** Base64 AES-GCM ciphertext */
  ciphertext: string;
  /** Base64 IV */
  iv: string;
  /** Base64 RSA-OAEP encrypted AES key (recipient) */
  encryptedKey: string;
  /** Base64 RSA-OAEP encrypted AES key (sender) */
  encryptedKeyForSelf: string;
}
