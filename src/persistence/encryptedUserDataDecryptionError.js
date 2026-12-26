// Custom error thrown by the encrypted-user-data load/login paths.
// Mirrors v1's DecryptionError taxonomy. Codes:
//   - 'WRONG_PIN'      — AES-GCM auth tag failure (wrong PIN, tampered ct, etc.)
//   - 'CORRUPTED_DATA' — salt missing while ciphertext present, or post-decrypt JSON parse failure
//   - 'QUOTA_EXCEEDED' — reserved (never thrown by v1, kept for parity)

export class EncryptedUserDataDecryptionError extends Error {
  constructor(code, message) {
    super(message)
    this.name = 'EncryptedUserDataDecryptionError'
    this.code = code
  }
}
