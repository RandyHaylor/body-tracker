// Bytes per step: a function takes only so many arguments at once.
const STEP_BYTE_LENGTH = 0x8000

export function convertBytesToBase64Text(bytes) {
  let binaryText = ''
  for (let position = 0; position < bytes.length; position += STEP_BYTE_LENGTH) {
    binaryText += String.fromCharCode(...bytes.subarray(position, position + STEP_BYTE_LENGTH))
  }
  return btoa(binaryText)
}
