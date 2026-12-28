// When each app setting that travels with the data was last chosen.
// Returns { [settingName]: time }, or undefined if none ever was.

import { readNextChangeTime } from './readNextChangeTime.js'
import { writeInFixedOrder } from './writeInFixedOrder.js'

export function noteChangesInAppSettings(formerUserData, changedUserData, currentTime) {
  const { appSettings: formerSettings = {} } = formerUserData
  const { appSettings = {}, appSettingsChanged } = changedUserData
  const chosenNames = Object.keys(appSettings).filter((settingName) => writeInFixedOrder(appSettings[settingName]) !== writeInFixedOrder(formerSettings[settingName]))
  if (chosenNames.length === 0) return appSettingsChanged
  return {
    ...appSettingsChanged,
    ...Object.fromEntries(chosenNames.map((settingName) => [settingName, readNextChangeTime(appSettingsChanged?.[settingName], currentTime)]))
  }
}
