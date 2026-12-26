// AES-CBC without padding, for input that is a multiple of 16 bytes. Web Crypto
// always adds a padding block; it is cut off again.

const AES_BLOCK_BYTES = 16

export async function encryptAesCbcWithoutPadding(keyBytes, initializationVector, plainBytes) {
  if (plainBytes.length % AES_BLOCK_BYTES !== 0) throw new Error('encryptAesCbcWithoutPadding: input must be a multiple of 16 bytes')
  const cryptoKey = await globalThis.crypto.subtle.importKey('raw', keyBytes, 'AES-CBC', false, ['encrypt'])
  const paddedResult = await globalThis.crypto.subtle.encrypt({ name: 'AES-CBC', iv: initializationVector }, cryptoKey, plainBytes)
  return new Uint8Array(paddedResult).slice(0, plainBytes.length)
}
