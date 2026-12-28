// Decrypts { iv, ciphertext } with a derived AES-GCM key and the protected text it
// was encrypted with. Throws on auth-tag failure, which happens for ANY of: wrong
// PIN (different derived key), changed ciphertext, salt, IV or protected text, or
// truncated ciphertext. Callers MUST surface these as a single error ("wrong PIN or
// corrupted file"); the distinction is a side channel and must not be leaked.

const TAG_BIT_LENGTH = 128

export async function decryptBytesWithAesGcmKey({ iv, ciphertext }, key, protectedText) {
  const bytesBuffer = await globalThis.crypto.subtle.decrypt(
    { name: 'AES-GCM', iv, additionalData: new TextEncoder().encode(protectedText), tagLength: TAG_BIT_LENGTH },
    key,
    ciphertext
  )
  return new Uint8Array(bytesBuffer)
}
