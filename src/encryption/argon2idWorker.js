// Calculates in the background, because it can take seconds on a phone. One worker for
// one calculation: whoever started it ends it, and its memory is free again.
//   { password, salt }     answered with { keyBytes }
//   { isTrial: true }      answered with { isRight }: the example of RFC 9106
// or with { hasFailed: true }.

import { calculateArgon2id } from './calculateArgon2id.js'
import { KEY_DERIVATION_PARAMETERS } from './keyDerivationParameters.js'
import { RFC_9106_EXAMPLE } from './rfc9106Example.js'

const KEY_BYTE_LENGTH = 32

async function readWasmFile(fileName) {
  const response = await fetch(new URL('../../third_party/argon2id/dist/' + fileName, import.meta.url))
  if (!response.ok) throw new Error('The file is not there')
  return response.arrayBuffer()
}

async function answerRequest({ password, salt, isTrial }) {
  if (isTrial) {
    const resultBytes = await calculateArgon2id(RFC_9106_EXAMPLE.input, readWasmFile)
    const resultInHex = Array.from(resultBytes, (oneByte) => oneByte.toString(16).padStart(2, '0')).join('')
    return { isRight: resultInHex === RFC_9106_EXAMPLE.resultInHex }
  }
  const { memoryKiB, iterations, parallelism } = KEY_DERIVATION_PARAMETERS
  return {
    keyBytes: await calculateArgon2id({ password, salt, memoryKiB, iterations, parallelism, outputByteLength: KEY_BYTE_LENGTH }, readWasmFile)
  }
}

self.onmessage = async function answerInBackground(messageEvent) {
  try {
    self.postMessage(await answerRequest(messageEvent.data))
  } catch (calculationError) {
    self.postMessage({ hasFailed: true })
  }
}
