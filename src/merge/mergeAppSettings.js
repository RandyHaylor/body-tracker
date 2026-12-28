// The app settings that travel with the data: each counts separately, and the one
// chosen later stays. One that was never chosen gives way to one that was.
// Returns { appSettings?, appSettingsChanged? }.

import { mergeSettings } from './mergeSettings.js'

export function mergeAppSettings(oneUserData, otherUserData) {
  const { settings, times } = mergeSettings(...[oneUserData, otherUserData].map(({ appSettings = {}, appSettingsChanged = {} }) => ({
    settings: new Map(Object.entries(appSettings)),
    readTime: (settingName) => appSettingsChanged[settingName] || '',
    timedNames: Object.keys(appSettingsChanged)
  })))
  if (settings.size === 0) return {}
  return { appSettings: Object.fromEntries(settings), appSettingsChanged: times }
}
