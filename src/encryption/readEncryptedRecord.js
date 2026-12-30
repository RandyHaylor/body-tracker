// Returns the fields of an encrypted record of this version's format, or null if one
// is missing or has a wrong kind of value. Never trusts what it gets: it may come
// from a file. Any other fields are left out.
// The values for making the key must be exactly the app's own. So a changed file can
// neither ask for a weaker key nor for so much memory that the app breaks down.

import { ENCRYPTED_RECORD_FORMAT } from './encryptedRecordFormat.js'
import { KEY_DERIVATION_PARAMETERS } from './keyDerivationParameters.js'

const SALT_BYTE_LENGTH = 16
const INITIALIZATION_VECTOR_BYTE_LENGTH = 12
const SHORTEST_CIPHERTEXT_BYTE_LENGTH = 17
// A creation time (createDataId.js), or a random UUID.
const ID_PATTERN = /^(\d{13}|[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12})$/
const BASE64_PATTERN = /^[A-Za-z\d+/]+={0,2}$/

const checkWhetherIsId = (value) => typeof value === 'string' && ID_PATTERN.test(value)

function countBytesOfBase64Text(value) {
  if (typeof value !== 'string' || value.length % 4 !== 0 || !BASE64_PATTERN.test(value)) return 0
  return value.length / 4 * 3 - (value.endsWith('==') ? 2 : value.endsWith('=') ? 1 : 0)
}

function checkWhetherHasParametersOfApp(keyDerivation) {
  const parameterNames = Object.keys(KEY_DERIVATION_PARAMETERS)
  return Object.keys(keyDerivation ?? {}).length === parameterNames.length
    && parameterNames.every((oneName) => keyDerivation[oneName] === KEY_DERIVATION_PARAMETERS[oneName])
}

export function readEncryptedRecord({ format, dataId, formerDataIds, keyDerivation, salt, iv, ciphertext }) {
  const isComplete = format === ENCRYPTED_RECORD_FORMAT
    && checkWhetherIsId(dataId)
    && Array.isArray(formerDataIds) && formerDataIds.every(checkWhetherIsId)
    && checkWhetherHasParametersOfApp(keyDerivation)
    && countBytesOfBase64Text(salt) === SALT_BYTE_LENGTH
    && countBytesOfBase64Text(iv) === INITIALIZATION_VECTOR_BYTE_LENGTH
    && countBytesOfBase64Text(ciphertext) >= SHORTEST_CIPHERTEXT_BYTE_LENGTH
  return isComplete ? { format, dataId, formerDataIds, keyDerivation, salt, iv, ciphertext } : null
}
