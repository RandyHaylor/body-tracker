// Mirrors v1 lines 416-421: serializes the IndexedDB-stored encrypted
// user data record into a JSON-safe shape (number arrays) suitable for
// writing into a `.btenc` Blob then uploading to Google Drive.

export function serializeEncryptedUserDataForGoogleDriveJsonBlob(encryptedData) {
  return {
    salt: Array.from(new Uint8Array(encryptedData.salt)),
    iv: Array.from(new Uint8Array(encryptedData.iv)),
    ciphertext: Array.from(new Uint8Array(encryptedData.ciphertext)),
    version: encryptedData.version
  }
}
