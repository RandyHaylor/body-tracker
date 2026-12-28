// The keyboard settings as switches: random key names, and whether to use the
// device's own keyboard and normal text fields. In the pop-up behind the gear
// and in App settings. A passcode and the password of a file always keep the
// secure keyboard, so that switch is named after the device's keyboard: it must
// not say that the keyboard on the screen is off. Giving up protection asks first.
//
// Signature: renderSecureKeyboardSwitches(parentElement, questionParentElement)
//   questionParentElement: where the question is shown, over everything in it.
// Returns a cleanup function.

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
    importantNoteText: '*The passcode and file password fields will still use the secure keyboard.',
    warningText: 'Meant for use on a computer. Less secure: your browser or keyboard may keep what you type, and keyloggers can read it. This includes notes. Others, including law enforcement, could use what was kept. Your passcode and the passwords of files always stay on the secure keyboard. Use your device’s keyboard for everything else?'
  }
]

export function renderSecureKeyboardSwitches(parentElement, questionParentElement) {
  const { ownerDocument } = parentElement
  function appendElement(containerElement, tagName, className, textContent) {
    const createdElement = ownerDocument.createElement(tagName)
    createdElement.className = className
    if (textContent !== undefined) createdElement.textContent = textContent
    if (tagName === 'button') createdElement.type = 'button'
    containerElement.appendChild(createdElement)
    return createdElement
  }

  function askThenGiveUpProtection({ settingName, warningText }) {
    const removeQuestion = renderConfirmationOverlay(questionParentElement, { message: warningText }, {
      onConfirmed() {
        removeQuestion()
        changeSecureKeyboardSetting({ [settingName]: false })
      },
      onCancelled() { removeQuestion() }
    })
  }

  const showStates = []
  for (const oneSetting of SETTINGS) {
    const switchButton = appendElement(parentElement, 'button', 'secure-keyboard-settings-switch')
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

  return unsubscribeFromSettings
}
