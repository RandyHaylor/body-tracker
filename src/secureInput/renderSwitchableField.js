// What the visible and the masked field share. A field shows what the app's own
// keyboard types. After the user turned the secure keyboard off it is a normal
// text field instead, except for a masked one: passcodes and the passwords of
// files are always typed on the secure keyboard. It switches at once and keeps what
// was typed.
//
// Signature: renderSwitchableField(hostElement, fieldOptions)
//   fieldOptions: { className, isMasked, placeholder?,
//                   placeholderForPasting? (for the normal text field),
//                   onContentChanged?, allowsLineBreaks? (for notes),
//                   onReturnPressed? (the screen's button for this field) }
// The return key, or Enter: a line break if the field allows them, else
// onReturnPressed, else typing is done and the keyboard closes.
// Returns { rootElement, fieldRegistration, readBufferedContent(), clearBuffer(), destroy() }

import {
  clearActiveSecureFieldRegistration,
  getActiveSecureFieldRegistration,
  setActiveSecureFieldRegistration,
  subscribeToActiveSecureFieldChanges
} from './secureInputActiveFieldRegistry.js'
import { renderNativeTextField } from './renderNativeTextField.js'
import { renderSecureKeyboardSettings } from './renderSecureKeyboardSettings.js'
import { getSecureKeyboardSettings, subscribeToSecureKeyboardSettings } from './secureKeyboardSettingsState.js'

export function renderSwitchableField(hostElement, fieldOptions) {
  const { className, isMasked, placeholder = '', placeholderForPasting = placeholder, onContentChanged, allowsLineBreaks = false, onReturnPressed = clearActiveSecureFieldRegistration } = fieldOptions
  const ownerDocument = hostElement.ownerDocument || globalThis.document
  let bufferedContent = ''
  // Only while it is a normal text field.
  let nativeField = null
  let removeSettings = null
  let showBufferedContent = null

  const fieldRoot = ownerDocument.createElement('div')
  fieldRoot.className = className
  fieldRoot.setAttribute('data-testid', className)

  function appendElement(tagName, elementClassName, textContent) {
    const createdElement = ownerDocument.createElement(tagName)
    createdElement.className = elementClassName
    if (textContent !== undefined) createdElement.textContent = textContent
    if (tagName === 'button') createdElement.type = 'button'
    fieldRoot.appendChild(createdElement)
    return createdElement
  }

  function changeContent(changedContent) {
    bufferedContent = changedContent
    showBufferedContent()
    if (onContentChanged) onContentChanged()
  }

  const fieldRegistration = {
    appendCharacter(character) { changeContent(bufferedContent + character) },
    deleteLastCharacter() { changeContent(bufferedContent.slice(0, -1)) },
    clearBuffer() { changeContent('') },
    pressReturn() {
      if (allowsLineBreaks) changeContent(bufferedContent + '\n')
      else onReturnPressed()
    },
    readBufferedContent() { return bufferedContent }
  }

  function appendClearButton() {
    const clearButton = appendElement('span', 'secure-field-clear', '✕')
    clearButton.addEventListener('click', (clickEvent) => {
      clickEvent.stopPropagation()
      fieldRegistration.clearBuffer()
    })
    return clearButton
  }

  function buildSecureContent() {
    const focusOverlayButton = appendElement('button', 'secure-field-focus-overlay')
    focusOverlayButton.setAttribute('aria-label', placeholder || 'Text')
    focusOverlayButton.addEventListener('click', () => setActiveSecureFieldRegistration(fieldRegistration))
    const contentSpan = appendElement('span', className + '-content')
    const placeholderSpan = appendElement('span', className + '-placeholder', placeholder)
    const clearButton = appendClearButton()
    showBufferedContent = function showSecureContent() {
      const isActive = getActiveSecureFieldRegistration() === fieldRegistration
      const isShown = Boolean(bufferedContent) || isActive
      contentSpan.replaceChildren()
      placeholderSpan.style.display = isShown ? 'none' : ''
      contentSpan.style.display = isShown ? '' : 'none'
      if (isShown) contentSpan.append(isMasked ? '●'.repeat(bufferedContent.length) : bufferedContent)
      if (isActive) {
        const cursorSpan = ownerDocument.createElement('span')
        cursorSpan.className = 'secure-field-cursor'
        contentSpan.append(cursorSpan)
      }
      // A long passcode is cut at its start: the end is where it is typed.
      if (isMasked) contentSpan.scrollLeft = contentSpan.scrollWidth
      clearButton.classList.toggle('secure-field-clear--active', Boolean(bufferedContent))
    }
  }

  function buildNativeContent() {
    nativeField = renderNativeTextField(fieldRoot, { placeholder: placeholderForPasting, allowsLineBreaks }, {
      onTextChanged: changeContent,
      onEnterPressed: onReturnPressed,
      // The keyboard of another field, such as a passcode, goes away.
      onFocused: clearActiveSecureFieldRegistration
    })
    const clearButton = appendClearButton()
    showBufferedContent = function showNativeContent() {
      nativeField.showText(bufferedContent)
      clearButton.classList.toggle('secure-field-clear--active', Boolean(bufferedContent))
      if (getActiveSecureFieldRegistration() !== fieldRegistration) return
      // Its keyboard is the user's own.
      clearActiveSecureFieldRegistration()
      nativeField.focus()
    }
    const gearButton = appendElement('button', 'secure-field-gear', '⚙\uFE0E')
    gearButton.setAttribute('aria-label', 'Keyboard settings')
    gearButton.addEventListener('click', function openSettings() {
      closeSettings()
      removeSettings = renderSecureKeyboardSettings(ownerDocument, { onCloseRequested: closeSettings })
    })
  }

  function closeSettings() {
    if (removeSettings) removeSettings()
    removeSettings = null
  }

  function buildContent() {
    const isNative = !isMasked && !getSecureKeyboardSettings().secureKeyboardEnabled
    if (showBufferedContent && isNative === Boolean(nativeField)) return
    fieldRoot.replaceChildren()
    fieldRoot.classList.toggle('secure-field--native', isNative)
    nativeField = null
    if (isNative) buildNativeContent()
    else buildSecureContent()
    showBufferedContent()
  }

  hostElement.appendChild(fieldRoot)
  buildContent()
  const unsubscribeFromSettings = subscribeToSecureKeyboardSettings(buildContent)
  const unsubscribeFromActiveField = subscribeToActiveSecureFieldChanges(() => showBufferedContent())

  return {
    rootElement: fieldRoot,
    fieldRegistration,
    readBufferedContent() { return bufferedContent },
    clearBuffer() { fieldRegistration.clearBuffer() },
    destroy() {
      unsubscribeFromSettings()
      unsubscribeFromActiveField()
      closeSettings()
      fieldRoot.remove()
    }
  }
}
