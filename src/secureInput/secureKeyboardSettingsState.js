// The keyboard's two settings, kept in memory: fields are drawn at once, but
// storage answers later. Stored with the device settings, because they are needed
// before login. Loaded at start (bootApplication.js), changed only by
// changeSecureKeyboardSetting.js, and back to the standard when they are deleted.
//   randomizeKeyNames:     keys have random names; off for screen readers
//   secureKeyboardEnabled: off: every field but a passcode is a normal text field

import { createDefaultDeviceSpecificUserSettings } from '../persistence/createDefaultDeviceSpecificUserSettings.js'

const { randomizeKeyNames, secureKeyboardEnabled } = createDefaultDeviceSpecificUserSettings()
const STANDARD_SETTINGS = { randomizeKeyNames, secureKeyboardEnabled }
let currentSettings = STANDARD_SETTINGS
const settingsSubscribers = new Set()

export function getSecureKeyboardSettings() {
  return currentSettings
}

// deviceSpecificSettings: null for the standard.
export function applySecureKeyboardSettings(deviceSpecificSettings) {
  const givenSettings = { ...STANDARD_SETTINGS, ...deviceSpecificSettings }
  currentSettings = {
    randomizeKeyNames: givenSettings.randomizeKeyNames, secureKeyboardEnabled: givenSettings.secureKeyboardEnabled
  }
  for (const notifySubscriber of [...settingsSubscribers]) notifySubscriber()
}

export function subscribeToSecureKeyboardSettings(notifySubscriber) {
  settingsSubscribers.add(notifySubscriber)
  return function unsubscribeFromSecureKeyboardSettings() {
    settingsSubscribers.delete(notifySubscriber)
  }
}
