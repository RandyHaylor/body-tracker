export function readBufferedContentFromSecureField(fieldRegistration) {
  if (!fieldRegistration) return ''
  return fieldRegistration.readBufferedContent()
}
