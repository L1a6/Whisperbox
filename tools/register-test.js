const { webcrypto } = require('crypto');

const crypto = webcrypto;
const encoder = new TextEncoder();

function toBase64(buffer) {
  return Buffer.from(buffer).toString('base64');
}

async function main() {
  const keyPair = await crypto.subtle.generateKey(
    {
      name: 'RSA-OAEP',
      modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: 'SHA-256',
    },
    true,
    ['encrypt', 'decrypt'],
  );

  const spki = await crypto.subtle.exportKey('spki', keyPair.publicKey);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const passwordKey = await crypto.subtle.importKey(
    'raw',
    encoder.encode('TestPass123!'),
    'PBKDF2',
    false,
    ['deriveKey'],
  );
  const wrappingKey = await crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt,
      iterations: 100000,
      hash: 'SHA-256',
    },
    passwordKey,
    { name: 'AES-KW', length: 256 },
    false,
    ['wrapKey', 'unwrapKey'],
  );
  const wrapped = await crypto.subtle.wrapKey('pkcs8', keyPair.privateKey, wrappingKey, 'AES-KW');

  const body = {
    username: `test_${Date.now()}`,
    display_name: 'Test User',
    password: 'TestPass123!',
    public_key: toBase64(spki),
    wrapped_private_key: toBase64(wrapped),
    pbkdf2_salt: toBase64(salt),
  };

  const response = await fetch('https://whisperbox.koyeb.app/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  const text = await response.text();
  console.log('status:', response.status);
  console.log('body:', text);
}

main().catch((err) => {
  console.error('script error:', err);
  process.exitCode = 1;
});
