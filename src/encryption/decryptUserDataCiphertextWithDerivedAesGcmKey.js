// Decrypts an EncryptedBlob ({ iv, ciphertext }) under a derived
// AES-GCM key. Throws on auth-tag failure — which happens for ANY
// of: wrong PIN (different derived key), tampered ciphertext, wrong
// salt, wrong IV, or truncated ciphertext. Callers MUST surface these
// as a single user-facing error ("wrong PIN or corrupted file"); the
// distinction is a side channel and must not be leaked.

export async function decryptUserDataCiphertextWithDerivedAesGcmKey(blob, key) {
  const decoder = new TextDecoder()

  const plaintextBuffer = await globalThis.crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: blob.iv },
    key,
    blob.ciphertext
  )

  return decoder.decode(plaintextBuffer)
}
