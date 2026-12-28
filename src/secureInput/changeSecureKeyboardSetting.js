// Uses a changed keyboard setting right away and keeps it on this device.
//   changedSetting: { randomizeKeyNames } or { secureKeyboardEnabled }

import { createDefaultDeviceSpecificUserSettings } from '../persistence/createDefaultDeviceSpecificUserSettings.js'
import { getDeviceSpecificUserSettings } from '../persistence/getDeviceSpecificUserSettings.js'
import { saveDeviceSpecificUserSettings } from '../persistence/saveDeviceSpecificUserSettings.js'
import { applySecureKeyboardSettings, getSecureKeyboardSettings } from './secureKeyboardSettingsState.js'
import { logProblem } from '../logging/logProblem.js'
import { logStep } from '../logging/logStep.js'

export async function changeSecureKeyboardSetting(changedSetting) {
  applySecureKeyboardSettings({ ...getSecureKeyboardSettings(), ...changedSetting })
  logStep('A setting was changed', { 'setting': Object.keys(changedSetting)[0] })
  try {
    await saveDeviceSpecificUserSettings({
      ...(await getDeviceSpecificUserSettings() || createDefaultDeviceSpecificUserSettings()), ...changedSetting
    })
  } catch (saveError) {
    logProblem('The setting could not be stored; it is used until the app closes', saveError)
  }
}
