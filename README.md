# WhisperBox 🔐

> End-to-end encrypted messaging. The server never sees your plaintext.

[![E2EE](https://img.shields.io/badge/Encryption-E2EE-00e5a0?style=flat-square)](#)
[![AES-256-GCM](https://img.shields.io/badge/Cipher-AES--256--GCM-00e5a0?style=flat-square)](#)
[![RSA-OAEP](https://img.shields.io/badge/Key%20Exchange-RSA--OAEP--2048-00e5a0?style=flat-square)](#)

---

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                         CLIENT (Browser)                        │
│                                                                 │
│  ┌──────────┐    ┌──────────────┐    ┌────────────────────┐    │
│  │   React  │───▶│ Crypto Layer │───▶│   IndexedDB        │    │
│  │   UI     │    │              │    │   (Private Key)     │    │
│  └──────────┘    │ • AES-GCM    │    └────────────────────┘    │
│       │          │ • RSA-OAEP   │                               │
│       │          └──────────────┘                               │
│       │                 │                                        │
│       ▼                 ▼                                        │
│  ┌──────────────────────────────┐                               │
│  │     Axios API Client          │                               │
│  │  (JWT interceptor, HTTPS)     │                               │
│  └──────────────────────────────┘                               │
└────────────────────────────┬────────────────────────────────────┘
                             │ HTTPS only — ciphertext only
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│                     SERVER (WhisperBox API)                      │
│                                                                  │
│   /auth/register   /auth/login   /auth/me   /users/search      │
│   /users/{id}/public-key   /conversations   /messages          │
│                                                                  │
│   Stores:                                                        │
│   • User credentials (hashed)                                    │
│   • Public keys (base64 SPKI)                                    │
│   • Wrapped private keys + PBKDF2 salt                           │
│   • Encrypted message payloads (ciphertext only)                 │
│                                                                  │
│   ✗ NEVER sees:                                                  │
│   • Private keys                                                 │
│   • Message plaintext                                            │
│   • Session (AES) keys in raw form                               │
└─────────────────────────────────────────────────────────────────┘
```

---

## Encryption Flow

### Sending a Message (Alice → Bob)

```
Alice types: "Hello Bob"
                │
                ▼
1. GENERATE ephemeral AES-GCM-256 session key  ← crypto.subtle.generateKey()
2. GENERATE random 12-byte IV                  ← crypto.getRandomValues()
3. ENCRYPT plaintext with session key + IV     ← crypto.subtle.encrypt(AES-GCM)
   → ciphertext  (e.g. "3f8a9b...")
                │
                ▼
4. FETCH Bob's RSA public key from server      ← GET /users/{bobId}/public-key
5. ENCRYPT session key with Bob's public key   ← crypto.subtle.encrypt(RSA-OAEP)
   → encryptedKey  (e.g. "7c2d1e...")
6. ENCRYPT session key with own public key     ← crypto.subtle.encrypt(RSA-OAEP)
   → encryptedKeyForSelf (e.g. "9aa1bc...")
                │
                ▼
7. SEND to server:
   {
     to: "bob-uuid",
     payload: {
       ciphertext:          base64(ciphertext),
       encryptedKey:        base64(encryptedKey),
       encryptedKeyForSelf: base64(encryptedKeyForSelf),
       iv:                  base64(IV)
     }
   }
```

### Receiving a Message (Bob's device)

```
Server delivers: { payload: { ciphertext, encryptedKey, encryptedKeyForSelf, iv } }
                │
                ▼
1. LOAD Bob's private key from IndexedDB       ← loadKeyPair(userId)
2. DECRYPT encryptedKey with private key       ← crypto.subtle.decrypt(RSA-OAEP)
   → raw AES session key bytes
3. IMPORT raw bytes as AES-GCM CryptoKey      ← crypto.subtle.importKey()
4. DECRYPT ciphertext with session key + IV   ← crypto.subtle.decrypt(AES-GCM)
   → "Hello Bob"  ✓
```

---

## Key Management

### Key Generation (Registration)
```
User registers
      │
      ▼
Generate RSA-OAEP-2048 key pair          crypto.subtle.generateKey()
   ├──▶ Export public key as SPKI     crypto.subtle.exportKey('spki', publicKey)
   ├──▶ Generate PBKDF2 salt          crypto.getRandomValues()
   ├──▶ Derive AES-KW key             crypto.subtle.deriveKey(PBKDF2)
   ├──▶ Wrap private key              crypto.subtle.wrapKey('pkcs8', privateKey)
   └──▶ POST /auth/register           { public_key, wrapped_private_key, pbkdf2_salt }
       + Store private key CryptoKey in IndexedDB (non-exportable)
```

### Key Lookup Flow (Sending)
```
Sending message to Bob
      │
      ▼
GET /users/{bobId}/public-key
      │
   └──▶ base64(SPKI)
         └──▶ crypto.subtle.importKey('spki', spki, 'RSA-OAEP', ...)
                         └──▶ Use for RSA-OAEP encryption
```

### Key Storage Details

| Key       | Location          | Format                 | Transmitted? | Extractable? |
|-----------|-------------------|------------------------|--------------|--------------|
| Public    | Server + IndexedDB| SPKI (base64)          | Yes (by design) | Yes    |
| Private (wrapped) | Server    | AES-KW blob (base64)   | Yes (encrypted) | N/A |
| Private (local)   | IndexedDB | CryptoKey (non-exportable) | **Never** | No |

---

## Security Trade-offs

### What we did right
| Decision | Rationale |
|---|---|
| AES-256-GCM | Authenticated encryption — prevents both eavesdropping AND tampering |
| RSA-OAEP-2048 | Standard asymmetric scheme; SHA-256 hash provides collision resistance |
| Ephemeral session keys | Each message uses a fresh AES key; compromise of one doesn't affect others |
| AES-KW wrapping | Private key is encrypted with a password-derived key before storage |
| `sessionStorage` for tokens | Cleared on tab close; not persistent like `localStorage` |
| Sender self-copy | Sent messages remain decryptable by the sender |
| Decryption error types | `WRONG_KEY`, `TAMPERED`, `CORRUPT_DATA` — server cannot weaponize error info |
| No key in `localStorage` | Follows brief requirement; avoids plaintext key exposure |

### Known Limitations

1. **Password recovery risk** — Wrapped private keys are only recoverable with the correct password. If a user forgets it, old messages are unrecoverable.

2. **No forward secrecy** — RSA-OAEP is used for key exchange. True forward secrecy would use ECDH with ephemeral key pairs per session (Signal Protocol style).

3. **No key rotation** — Users keep the same key pair indefinitely. Production apps rotate keys periodically.

4. **Browser storage dependency** — If user clears browser data, they must log in again to unwrap keys. If the wrapped key is deleted server-side, messages are lost.

---

## Tech Stack

| Layer | Technology | Reason |
|---|---|---|
| Framework | React 18 + TypeScript | Type safety, especially for crypto payloads |
| Build | Vite | Fast HMR, ESM-native |
| Styling | Tailwind CSS | Rapid, consistent UI |
| State | Zustand | Lightweight, no boilerplate |
| HTTP | Axios | JWT interceptors, clean error handling |
| Key Storage | IndexedDB via `idb` | Browser-native, not accessible to other origins |
| Key Wrapping | PBKDF2 + AES-KW | Encrypts private keys for server storage |
| Crypto | Web Crypto API (native) | Hardware-accelerated, no third-party crypto libs |
| Routing | React Router v6 | Industry standard |

---

## Running Locally

```bash
# Install dependencies
npm install

# Start dev server
npm run dev

# Build for production
npm run build
```

App runs at `http://localhost:5173`

---

## Project Structure

```
src/
├── crypto/           # All E2EE logic (isolated, no UI imports)
│   ├── keyManager.ts   # RSA key gen, IndexedDB storage
│   ├── encryption.ts   # Hybrid encrypt (AES-GCM + RSA-OAEP)
│   ├── decryption.ts   # Hybrid decrypt with typed error handling
│   └── utils.ts        # Buffer ↔ Base64 conversions
├── api/              # HTTP layer (Axios)
├── store/            # Zustand state (auth, messages)
├── pages/            # Route components
├── components/       # Reusable UI
├── types/            # TypeScript interfaces
└── utils/            # Input validators
```

---

## API Reference

Base URL: `https://whisperbox.koyeb.app`

All endpoints (except auth) require `Authorization: Bearer <token>` header.

| Method | Endpoint | Description |
|---|---|---|
| POST | `/auth/register` | Create account |
| POST | `/auth/login` | Authenticate |
| GET | `/users/search?q=...` | Search users |
| GET | `/users/:userId/public-key` | Get user's public key |
| GET | `/conversations` | List conversations |
| GET | `/conversations/:userId/messages` | Get conversation history |
| POST | `/messages` | Send encrypted message |
