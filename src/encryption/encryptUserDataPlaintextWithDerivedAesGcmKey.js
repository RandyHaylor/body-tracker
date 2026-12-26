// Encrypts a plaintext string under a derived AES-GCM key using a
// FRESH random 12-byte (96-bit) IV generated per call. GCM is
// catastrophically broken if a (key, IV) pair is ever reused — never
// cache or pre-generate IVs.
//
// Returns the in-memory EncryptedBlob shape: { iv, ciphertext }.
// Salt and envelope version live OUTSIDE this module, at the .btenc
// file-IO boundary. The ciphertext bytes include the trailing 16-byte
// GCM auth tag.

const IV_BYTE_LENGTH = 12

export async function encryptUserDataPlaintextWithDerivedAesGcmKey(plaintext, key) {
  const encoder = new TextEncoder()
  const plaintextAsBytes = encoder.encode(plaintext)
  const aesGcmInitializationVector = globalThis.crypto.getRandomValues(new Uint8Array(IV_BYTE_LENGTH))

  const ciphertextBuffer = await globalThis.crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: aesGcmInitializationVector },
    key,
    plaintextAsBytes
  )

  return {
    iv: aesGcmInitializationVector,
    ciphertext: new Uint8Array(ciphertextBuffer)
  }
}
