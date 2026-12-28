// The pop-up behind the gear on the keyboard, and on a normal text field: random
// key names, and whether to use the device's own keyboard and normal text fields.
// A passcode always keeps the secure keyboard, so that switch is named after the
// device's keyboard: it must not say that the keyboard on the screen is off.
// Giving up protection asks first.
// On the page's body, so nothing cuts it off; who opens it also closes it.
//
// Signature: renderSecureKeyboardSettings(ownerDocument, { onCloseRequested() })
// Returns a function that removes it.

import { renderConfirmationOverlay } from '../ui/widgets/confirmationOverlay/renderConfirmationOverlay.js'
import { changeSecureKeyboardSetting } from './changeSecureKeyboardSetting.js'
import { getSecureKeyboardSettings, subscribeToSecureKeyboardSettings } from './secureKeyboardSettingsState.js'

// Both settings protect while they are true. switchIsOnWhen: the value that shows
// the switch as on.
const SETTINGS = [
  {
    settingName: 'randomizeKeyNames',
    switchIsOnWhen: true,
    labelText: 'Randomize key names',
    noteText: 'Only applies to the secure keyboard and its number pads. Keys get new random names each time it opens. Turn it off if a screen reader has to say the keys.',
    warningText: 'This is slightly less secure and intended for screen reading software, for accessibility. Turn random key names off?'
  },
  {
    settingName: 'secureKeyboardEnabled',
    switchIsOnWhen: false,
    labelText: 'Use my device’s keyboard',
    noteText: 'Type in normal text fields, with your own keyboard.',
    importantNoteText: '*The passcode field will still use the secure keyboard.',
    warningText: 'Meant for use on a computer. Less secure: your browser or keyboard may keep what you type, and keyloggers can read it. This includes notes and report passwords. Others, including law enforcement, could use what was kept. Your passcode always stays on the secure keyboard. Use your device’s keyboard for everything else?'
  }
]

export function renderSecureKeyboardSettings(ownerDocument, eventCallbacks) {
  function appendElement(parentElement, tagName, className, textContent) {
    const createdElement = ownerDocument.createElement(tagName)
    createdElement.className = className
    if (textContent !== undefined) createdElement.textContent = textContent
    if (tagName === 'button') createdElement.type = 'button'
    parentElement.appendChild(createdElement)
    return createdElement
  }

  const popUpElement = appendElement(ownerDocument.body, 'div', 'secure-keyboard-settings')
  popUpElement.setAttribute('role', 'dialog')
  popUpElement.setAttribute('aria-label', 'Keyboard settings')
  const panelElement = appendElement(popUpElement, 'div', 'secure-keyboard-settings-panel')
  appendElement(panelElement, 'h2', 'secure-keyboard-settings-title', 'Keyboard settings')

  function askThenGiveUpProtection({ settingName, warningText }) {
    const removeQuestion = renderConfirmationOverlay(popUpElement, { message: warningText }, {
      onConfirmed() {
        removeQuestion()
        changeSecureKeyboardSetting({ [settingName]: false })
      },
      onCancelled() { removeQuestion() }
    })
  }

  const showStates = []
  for (const oneSetting of SETTINGS) {
    const switchButton = appendElement(panelElement, 'button', 'secure-keyboard-settings-switch')
    switchButton.setAttribute('role', 'switch')
    const textElement = appendElement(switchButton, 'span', 'secure-keyboard-settings-text')
    appendElement(textElement, 'strong', '', oneSetting.labelText)
    appendElement(textElement, 'span', 'secure-keyboard-settings-note', oneSetting.noteText)
    if (oneSetting.importantNoteText) appendElement(textElement, 'span', 'secure-keyboard-settings-important-note', oneSetting.importantNoteText)
    appendElement(switchButton, 'span', 'secure-keyboard-settings-knob')
    switchButton.addEventListener('click', function changeSetting() {
      if (getSecureKeyboardSettings()[oneSetting.settingName]) askThenGiveUpProtection(oneSetting)
      else changeSecureKeyboardSetting({ [oneSetting.settingName]: true })
    })
    showStates.push(() => switchButton.setAttribute('aria-checked', String(getSecureKeyboardSettings()[oneSetting.settingName] === oneSetting.switchIsOnWhen)))
  }
  function showAllStates() { for (const showState of showStates) showState() }
  showAllStates()
  const unsubscribeFromSettings = subscribeToSecureKeyboardSettings(showAllStates)

  const doneButton = appendElement(panelElement, 'button', 'secure-keyboard-settings-done bt-themed-back-button', 'Done')
  doneButton.addEventListener('click', () => eventCallbacks.onCloseRequested())
  doneButton.focus()

  return function removeSecureKeyboardSettings() {
    unsubscribeFromSettings()
    popUpElement.remove()
  }
}
