// Uses a changed keyboard setting right away and keeps it on this device.
//   changedSetting: { randomizeKeyNames } or { secureKeyboardEnabled }

import { createDefaultDeviceSpecificUserSettings } from '../persistence/createDefaultDeviceSpecificUserSettings.js'
import { getDeviceSpecificUserSettings } from '../persistence/getDeviceSpecificUserSettings.js'
import { saveDeviceSpecificUserSettings } from '../persistence/saveDeviceSpecificUserSettings.js'
import { applySecureKeyboardSettings, getSecureKeyboardSettings } from './secureKeyboardSettingsState.js'

export async function changeSecureKeyboardSetting(changedSetting) {
  applySecureKeyboardSettings({ ...getSecureKeyboardSettings(), ...changedSetting })
  try {
    await saveDeviceSpecificUserSettings({
      ...(await getDeviceSpecificUserSettings() || createDefaultDeviceSpecificUserSettings()), ...changedSetting
    })
  } catch (saveError) {
    console.error('Saving the keyboard setting failed; it is used until the app closes:', saveError)
  }
}
