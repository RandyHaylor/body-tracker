// How the key is made from the passcode, as every encrypted record says it in its
// readable part: the second recommended option of RFC 9106, section 4.
// The app calculates only with these values, never with those of a record. Other
// values need a new number in encryptedRecordFormat.js.

export const KEY_DERIVATION_PARAMETERS = Object.freeze({
  algorithm: 'argon2id', version: 19, memoryKiB: 65536, iterations: 3, parallelism: 4
})
