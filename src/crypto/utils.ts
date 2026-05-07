/**
 * Crypto utility functions for encoding/decoding between
 * ArrayBuffer, Base64, and strings used throughout the E2EE layer.
 */

type ByteArray = Uint8Array<ArrayBuffer>;

function copyToArrayBuffer(view: Uint8Array): ArrayBuffer {
  const buffer = new ArrayBuffer(view.byteLength);
  new Uint8Array(buffer).set(view);
  return buffer;
}

/** ArrayBuffer/SharedArrayBuffer → Base64 string */
export function bufferToBase64(buffer: ArrayBufferLike): string {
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
  return copyToArrayBuffer(bytes);
}

/** string → ArrayBuffer (UTF-8) */
export function stringToBuffer(str: string): ArrayBuffer {
  const encoded = new TextEncoder().encode(str);
  return copyToArrayBuffer(encoded);
}

/** ArrayBuffer/SharedArrayBuffer → string (UTF-8) */
export function bufferToString(buffer: ArrayBufferLike): string {
  return new TextDecoder().decode(new Uint8Array(buffer));
}

/** Generate cryptographically random bytes */
export function randomBytes(length: number): ByteArray {
  const bytes = new Uint8Array(length) as ByteArray;
  return crypto.getRandomValues(bytes);
}

/** Generate a cryptographically random nonce (base64) for replay attack prevention */
export function generateNonce(): string {
  return bufferToBase64(randomBytes(16).buffer);
}
