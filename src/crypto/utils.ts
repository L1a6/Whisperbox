/**
 * Crypto utility functions for encoding/decoding between
 * ArrayBuffer, Base64, and strings used throughout the E2EE layer.
 */

/** ArrayBuffer → Base64 string */
export function bufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

/** Base64 string → ArrayBuffer */
export function base64ToBuffer(base64: string): ArrayBuffer {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

/** string → ArrayBuffer (UTF-8) */
export function stringToBuffer(str: string): ArrayBuffer {
  return new TextEncoder().encode(str).buffer;
}

/** ArrayBuffer → string (UTF-8) */
export function bufferToString(buffer: ArrayBuffer): string {
  return new TextDecoder().decode(buffer);
}

/** Generate cryptographically random bytes */
export function randomBytes(length: number): Uint8Array {
  return crypto.getRandomValues(new Uint8Array(length));
}

/** Generate a cryptographically random nonce (base64) for replay attack prevention */
export function generateNonce(): string {
  return bufferToBase64(randomBytes(16).buffer);
}
