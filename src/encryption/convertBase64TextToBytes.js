export function convertBase64TextToBytes(base64Text) {
  const binaryText = atob(base64Text)
  const bytes = new Uint8Array(binaryText.length)
  for (let position = 0; position < bytes.length; position++) bytes[position] = binaryText.charCodeAt(position)
  return bytes
}
