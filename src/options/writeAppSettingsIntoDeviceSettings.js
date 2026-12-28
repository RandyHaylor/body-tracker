// The device keeps a readable copy of the app settings in the user data: the login
// screen needs them before the passcode is known, and all screens read that copy.
// Returns the device settings with it. A setting that was never chosen in the data
// stays as it is on this device.
//   deviceSpecificSettings: as stored, or null

import { createDefaultDeviceSpecificUserSettings } from '../persistence/createDefaultDeviceSpecificUserSettings.js'
import { readAppSettings } from './readAppSettings.js'

export function writeAppSettingsIntoDeviceSettings(deviceSpecificSettings, userData) {
  return { ...(deviceSpecificSettings || createDefaultDeviceSpecificUserSettings()), ...readAppSettings(userData?.appSettings) }
}
