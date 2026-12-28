// Custom error thrown by the encrypted-user-data load/login paths.
// Mirrors v1's DecryptionError taxonomy. Codes:
//   - 'WRONG_PIN'      — AES-GCM auth tag failure (wrong PIN, tampered ct, etc.)
//   - 'OTHER_VERSION'  — saved by another version of the app; never counts as a wrong try
//   - 'CORRUPTED_DATA' — parts of the record are missing, or the decrypted data can't be read
//   - 'QUOTA_EXCEEDED' — reserved (never thrown by v1, kept for parity)

export class EncryptedUserDataDecryptionError extends Error {
  constructor(code, message) {
    super(message)
    this.name = 'EncryptedUserDataDecryptionError'
    this.code = code
  }
}
