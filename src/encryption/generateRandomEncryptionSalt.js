// Generates a fresh 16-byte (128-bit) random salt for Argon2id, the length that RFC
// 9106 recommends. Salts are not secret: they make sure that the same passcode gives
// everyone another key, so that nobody can work out keys in advance. One salt for a
// person's data until the passcode changes, stored readable with the data.

const SALT_BYTE_LENGTH = 16

export function generateRandomEncryptionSalt() {
  return globalThis.crypto.getRandomValues(new Uint8Array(SALT_BYTE_LENGTH))
}
