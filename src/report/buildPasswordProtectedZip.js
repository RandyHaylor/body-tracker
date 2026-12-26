// Builds a zip archive with one AES-256 encrypted file (the WinZip "AE-2"
// format, which 7-Zip and similar programs open), with Web Crypto only. The
// file is stored, not compressed. Its name is not encrypted in this format, so
// it must say nothing personal. Returns the archive as bytes.

import { joinByteArrays } from './joinByteArrays.js'

const KEY_DERIVATION_ROUNDS = 1000
const SALT_BYTES = 16
const KEY_BYTES = 32
const VERIFICATION_BYTES = 2
const AUTHENTICATION_BYTES = 10
const AES_BLOCK_BYTES = 16
const ENCRYPTED_METHOD = 99
const VERSION_NEEDED = 51
// Bit 0: encrypted. Bit 11: the name is UTF-8.
const GENERAL_FLAGS = 1 + 2048
// 1 January 1980: the archive does not say when it was made.
const NEUTRAL_DATE = 33

const encodeText = (text) => new TextEncoder().encode(text)
const encodeNumber = (oneNumber, byteCount) => Uint8Array.from({ length: byteCount }, (unusedValue, byteIndex) => Math.floor(oneNumber / 256 ** byteIndex) % 256)

// This format counts blocks from 1 with the lowest byte first, which Web Crypto
// cannot do, so each block gets its own counter.
async function encryptWithCountedBlocks(encryptionKey, plainBytes) {
  const cryptoKey = await globalThis.crypto.subtle.importKey('raw', encryptionKey, 'AES-CTR', false, ['encrypt'])
  const blockCount = Math.ceil(plainBytes.length / AES_BLOCK_BYTES)
  const encryptedBlocks = await Promise.all(Array.from({ length: blockCount }, async (unusedValue, blockIndex) => new Uint8Array(
    await globalThis.crypto.subtle.encrypt(
      { name: 'AES-CTR', counter: encodeNumber(blockIndex + 1, AES_BLOCK_BYTES), length: 64 },
      cryptoKey,
      plainBytes.slice(blockIndex * AES_BLOCK_BYTES, (blockIndex + 1) * AES_BLOCK_BYTES)
    )
  )))
  return joinByteArrays(encryptedBlocks)
}

export async function buildPasswordProtectedZip(fileName, fileBytes, password) {
  if (!password) throw new Error('buildPasswordProtectedZip: a password is required')
  const salt = globalThis.crypto.getRandomValues(new Uint8Array(SALT_BYTES))
  const passwordKey = await globalThis.crypto.subtle.importKey('raw', encodeText(password), 'PBKDF2', false, ['deriveBits'])
  const derivedBytes = new Uint8Array(await globalThis.crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-1', salt, iterations: KEY_DERIVATION_ROUNDS }, passwordKey, (2 * KEY_BYTES + VERIFICATION_BYTES) * 8
  ))
  const encryptedBytes = await encryptWithCountedBlocks(derivedBytes.slice(0, KEY_BYTES), fileBytes)
  const authenticationKey = await globalThis.crypto.subtle.importKey(
    'raw', derivedBytes.slice(KEY_BYTES, 2 * KEY_BYTES), { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']
  )
  const authenticationCode = new Uint8Array(await globalThis.crypto.subtle.sign('HMAC', authenticationKey, encryptedBytes)).slice(0, AUTHENTICATION_BYTES)
  const storedBytes = joinByteArrays([salt, derivedBytes.slice(2 * KEY_BYTES), encryptedBytes, authenticationCode])

  const nameBytes = encodeText(fileName)
  // Extra field: AES, version AE-2 (no checksum of the content), 256 bits, stored.
  const extraField = joinByteArrays([encodeNumber(0x9901, 2), encodeNumber(7, 2), encodeNumber(2, 2), encodeText('AE'), encodeNumber(3, 1), encodeNumber(0, 2)])
  const sharedHeader = joinByteArrays([
    encodeNumber(VERSION_NEEDED, 2), encodeNumber(GENERAL_FLAGS, 2), encodeNumber(ENCRYPTED_METHOD, 2), encodeNumber(0, 2), encodeNumber(NEUTRAL_DATE, 2),
    encodeNumber(0, 4), encodeNumber(storedBytes.length, 4), encodeNumber(fileBytes.length, 4), encodeNumber(nameBytes.length, 2), encodeNumber(extraField.length, 2)
  ])
  const localPart = joinByteArrays([encodeNumber(0x04034b50, 4), sharedHeader, nameBytes, extraField, storedBytes])
  const directoryPart = joinByteArrays([
    encodeNumber(0x02014b50, 4), encodeNumber(VERSION_NEEDED, 2), sharedHeader, encodeNumber(0, 2), encodeNumber(0, 2), encodeNumber(0, 2), encodeNumber(0, 4), encodeNumber(0, 4),
    nameBytes, extraField
  ])
  const endPart = joinByteArrays([
    encodeNumber(0x06054b50, 4), encodeNumber(0, 4), encodeNumber(1, 2), encodeNumber(1, 2), encodeNumber(directoryPart.length, 4), encodeNumber(localPart.length, 4), encodeNumber(0, 2)
  ])
  return joinByteArrays([localPart, directoryPart, endPart])
}
