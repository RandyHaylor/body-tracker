// Generic full-screen Yes/No confirmation overlay. Mirrors v1's
// ConfirmationOverlay.vue: a 92%-opaque backdrop, centered message, and two
// pill buttons. The Yes button uses destructive red by default; pass
// `positive: true` to switch it to the accent color. With `textToType`, Yes only
// works after that text was typed, in capitals or not.

import { appendTypeToConfirmLine } from '../typeToConfirmLine/appendTypeToConfirmLine.js'
import { renderSecureKeyboardForFields } from '../../../secureInput/renderSecureKeyboardForFields.js'
import { renderSecureVisibleTextField } from '../../../secureInput/renderSecureVisibleTextField.js'

export function renderConfirmationOverlay(rootElement, overlayOptions, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument || globalThis.document
  const optionsToUse = overlayOptions || {}
  const callbacksToUse = eventCallbacks || {}
  const messageText = optionsToUse.message || ''
  const isPositive = Boolean(optionsToUse.positive)

  const overlayRoot = ownerDocument.createElement('div')
  overlayRoot.className = 'bt-confirmation-overlay-root bt-pop-up'

  const backdropElement = ownerDocument.createElement('div')
  backdropElement.className = 'bt-confirmation-overlay-backdrop'
  overlayRoot.appendChild(backdropElement)

  const contentElement = ownerDocument.createElement('div')
  contentElement.className = 'bt-confirmation-overlay-content bt-pop-up-card'
  overlayRoot.appendChild(contentElement)

  const messageElement = ownerDocument.createElement('p')
  messageElement.className = 'bt-confirmation-overlay-message bt-scrolling-content'
  messageElement.textContent = messageText
  contentElement.appendChild(messageElement)

  const { textToType } = optionsToUse
  let textField = null
  if (textToType) {
    overlayRoot.classList.add('bt-confirmation-overlay-root--with-field')
    const fieldHostElement = ownerDocument.createElement('div')
    fieldHostElement.className = 'bt-confirmation-overlay-field-host'
    contentElement.appendChild(fieldHostElement)
    appendTypeToConfirmLine(fieldHostElement, textToType)
    textField = renderSecureVisibleTextField(fieldHostElement, {
      placeholder: "Type '" + textToType + "' to confirm",
      onContentChanged() { yesButtonElement.disabled = !checkWhetherTextIsTyped() },
      onReturnPressed: () => yesButtonElement.click()
    })
  }
  const checkWhetherTextIsTyped = () => !textField || textField.readBufferedContent().trim().toLowerCase() === textToType.toLowerCase()

  const buttonRowElement = ownerDocument.createElement('div')
  buttonRowElement.className = 'bt-confirmation-overlay-button-row bt-fixed-bottom-action-bar'
  contentElement.appendChild(buttonRowElement)

  const noButtonElement = ownerDocument.createElement('button')
  noButtonElement.type = 'button'
  noButtonElement.className = 'bt-confirmation-overlay-no-button'
  noButtonElement.textContent = 'No'
  buttonRowElement.appendChild(noButtonElement)

  const yesButtonElement = ownerDocument.createElement('button')
  yesButtonElement.type = 'button'
  yesButtonElement.className =
    'bt-confirmation-overlay-yes-button ' +
    (isPositive
      ? 'bt-confirmation-overlay-yes-button--positive'
      : 'bt-confirmation-overlay-yes-button--destructive')
  yesButtonElement.textContent = 'Yes'
  yesButtonElement.disabled = !checkWhetherTextIsTyped()
  buttonRowElement.appendChild(yesButtonElement)

  function handleYesClick() {
    if (typeof callbacksToUse.onConfirmed === 'function') callbacksToUse.onConfirmed()
  }
  function handleNoClick() {
    if (typeof callbacksToUse.onCancelled === 'function') callbacksToUse.onCancelled()
  }
  yesButtonElement.addEventListener('click', handleYesClick)
  noButtonElement.addEventListener('click', handleNoClick)

  const cleanupKeyboard = textField && renderSecureKeyboardForFields(overlayRoot, [textField])
  rootElement.appendChild(overlayRoot)

  return function cleanupConfirmationOverlay() {
    yesButtonElement.removeEventListener('click', handleYesClick)
    noButtonElement.removeEventListener('click', handleNoClick)
    if (textField) {
      cleanupKeyboard()
      textField.destroy()
    }
    if (overlayRoot.parentNode === rootElement) {
      rootElement.removeChild(overlayRoot)
    }
  }
}
