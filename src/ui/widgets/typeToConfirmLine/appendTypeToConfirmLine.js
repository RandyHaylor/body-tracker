// Says above a field what to type into it. It stays while someone types; the hint in the
// field does not (user, 2026-12-30). The same words as on the screen "Delete Local Files".
// Signature: appendTypeToConfirmLine(parentElement, textToType)

export function appendTypeToConfirmLine(parentElement, textToType) {
  const { ownerDocument } = parentElement
  const lineElement = ownerDocument.createElement('p')
  lineElement.className = 'bt-type-to-confirm-line'
  const wordElement = ownerDocument.createElement('strong')
  wordElement.textContent = textToType
  lineElement.append('To confirm, type ', wordElement, ' below:')
  parentElement.appendChild(lineElement)
}
