// Derives a non-extractable AES-GCM-256 CryptoKey from the user's
// passcode (PIN) and their per-user salt using PBKDF2-SHA256 with
// 600,000 iterations (OWASP 2023 recommendation).
//
// The PIN is encoded as UTF-8 before being imported as raw PBKDF2
// base material. The derived key is restricted to encrypt/decrypt
// usages and is NOT extractable — it cannot be exported as raw bytes,
// only used in subtle.encrypt/decrypt calls.

const PBKDF2_ITERATIONS = 600_000

export async function deriveAesGcmKeyFromUserPasscodeAndSalt(passcode, salt) {
  const encoder = new TextEncoder()
  const passcodeAsBytes = encoder.encode(passcode)

  const baseKey = await globalThis.crypto.subtle.importKey(
    'raw',
    passcodeAsBytes,
    'PBKDF2',
    false,
    ['deriveKey']
  )

  return globalThis.crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256'
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  )
}
