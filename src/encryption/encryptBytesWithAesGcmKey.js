// Encrypts bytes with a derived AES-GCM key and a FRESH random 12-byte (96-bit) IV
// made here for every call. GCM is catastrophically broken if a (key, IV) pair is
// ever reused: never cache or pre-generate IVs, or let the caller give one.
//
// protectedText stays readable elsewhere, but decrypting needs exactly the same
// text. Returns { iv, ciphertext }; the ciphertext ends with the 16-byte GCM auth tag.

const IV_BYTE_LENGTH = 12
const TAG_BIT_LENGTH = 128

export async function encryptBytesWithAesGcmKey(bytes, key, protectedText) {
  const initializationVector = globalThis.crypto.getRandomValues(new Uint8Array(IV_BYTE_LENGTH))
  const ciphertextBuffer = await globalThis.crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: initializationVector, additionalData: new TextEncoder().encode(protectedText), tagLength: TAG_BIT_LENGTH },
    key,
    bytes
  )
  return { iv: initializationVector, ciphertext: new Uint8Array(ciphertextBuffer) }
}
