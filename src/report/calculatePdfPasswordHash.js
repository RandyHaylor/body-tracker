// The password hash of PDF 2.0 encryption (ISO 32000-2, algorithm 2.B), with
// Web Crypto only. Returns 32 bytes.
//   userKeyBytes: empty for the user password; the 48 bytes of /U for the
//   owner password.

import { encryptAesCbcWithoutPadding } from './encryptAesCbcWithoutPadding.js'
import { joinByteArrays } from './joinByteArrays.js'

const HASH_NAMES_BY_REMAINDER = ['SHA-256', 'SHA-384', 'SHA-512']
const MINIMUM_ROUNDS = 64
const INPUT_REPEATS = 64

async function digestBytes(hashName, inputBytes) {
  return new Uint8Array(await globalThis.crypto.subtle.digest(hashName, inputBytes))
}

export async function calculatePdfPasswordHash(passwordBytes, saltBytes, userKeyBytes) {
  let hashBytes = await digestBytes('SHA-256', joinByteArrays([passwordBytes, saltBytes, userKeyBytes]))
  for (let roundNumber = 1; ; roundNumber++) {
    const repeatedInput = joinByteArrays(Array(INPUT_REPEATS).fill(joinByteArrays([passwordBytes, hashBytes, userKeyBytes])))
    const encryptedInput = await encryptAesCbcWithoutPadding(hashBytes.slice(0, 16), hashBytes.slice(16, 32), repeatedInput)
    // The first 16 bytes as one big number, modulo 3: 256 is 1 modulo 3, so the
    // sum of the bytes has the same remainder.
    const remainder = encryptedInput.slice(0, 16).reduce((byteSum, oneByte) => byteSum + oneByte, 0) % 3
    hashBytes = await digestBytes(HASH_NAMES_BY_REMAINDER[remainder], encryptedInput)
    if (roundNumber >= MINIMUM_ROUNDS && encryptedInput[encryptedInput.length - 1] <= roundNumber - 32) break
  }
  return hashBytes.slice(0, 32)
}
