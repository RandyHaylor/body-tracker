// Argon2id (RFC 9106), with the library in third_party/argon2id. The four lanes are
// calculated one after the other: the result is the same as with four threads.
//   readWasmFile(fileName): the content of a file in third_party/argon2id/dist
// Returns the bytes. Throws if the browser can't do it.
// The library leaves its memory filled, and the result could be worked out from
// that. So all of it is overwritten here.

import loadArgon2id from '../../third_party/argon2id/lib/setup.js'

export async function calculateArgon2id({ password, salt, memoryKiB, iterations, parallelism, outputByteLength, secret, associatedData }, readWasmFile) {
  let usedMemory = null
  const prepareLoading = (fileName) => async function loadWasmFile(importObject) {
    usedMemory = importObject.env.memory
    return WebAssembly.instantiate(await readWasmFile(fileName), importObject)
  }
  const runArgon2id = await loadArgon2id(prepareLoading('simd.wasm'), prepareLoading('no-simd.wasm'))
  try {
    return runArgon2id({
      password, salt, parallelism, passes: iterations, memorySize: memoryKiB, tagLength: outputByteLength, secret, ad: associatedData
    })
  } finally {
    new Uint8Array(usedMemory.buffer).fill(0)
  }
}
