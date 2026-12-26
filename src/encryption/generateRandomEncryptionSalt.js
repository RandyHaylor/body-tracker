// Generates a fresh 32-byte (256-bit) random salt for PBKDF2.
// Salts are not secret; their job is to defeat rainbow tables and
// prevent cross-user PBKDF2 sharing. One salt per user, generated
// once and persisted unencrypted alongside the user's data.

const SALT_BYTE_LENGTH = 32

export function generateRandomEncryptionSalt() {
  return globalThis.crypto.getRandomValues(new Uint8Array(SALT_BYTE_LENGTH))
}
