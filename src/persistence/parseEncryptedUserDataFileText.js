// Reads the text of a data file (.btenc) into its encrypted record:
//   { salt, iv, ciphertext: number[], version }
// Returns null when it is anything else. Files are never trusted: only these
// fields are kept.

const SALT_BYTE_LENGTH = 32
const INITIALIZATION_VECTOR_BYTE_LENGTH = 12

function checkWhetherIsByteList(value) {
  return Array.isArray(value) && value.length > 0
    && value.every((oneNumber) => Number.isInteger(oneNumber) && oneNumber >= 0 && oneNumber <= 255)
}

export function parseEncryptedUserDataFileText(fileText) {
  let parsedFile
  try {
    parsedFile = JSON.parse(fileText)
  } catch (parseError) {
    return null
  }
  const { salt, iv, ciphertext, version } = parsedFile || {}
  if (![salt, iv, ciphertext].every(checkWhetherIsByteList)) return null
  if (salt.length !== SALT_BYTE_LENGTH || iv.length !== INITIALIZATION_VECTOR_BYTE_LENGTH) return null
  return { salt, iv, ciphertext, version }
}
