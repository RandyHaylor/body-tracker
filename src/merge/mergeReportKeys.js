// What is left out of the doctor report: each choice counts separately.
// Returns { reportKeysLeftOut?, reportKeysChanged? }.

import { mergeSettings } from './mergeSettings.js'

export function mergeReportKeys(oneUserData, otherUserData) {
  const bothSides = [oneUserData, otherUserData]
  const { settings, times } = mergeSettings(...bothSides.map(({ reportKeysLeftOut = [], reportKeysChanged = {} }) => ({
    settings: new Map(reportKeysLeftOut.map((oneKey) => [oneKey, true])),
    readTime: (oneKey) => reportKeysChanged[oneKey] || '',
    timedNames: Object.keys(reportKeysChanged)
  })))
  return {
    ...(bothSides.some((oneSide) => oneSide.reportKeysLeftOut) ? { reportKeysLeftOut: [...settings.keys()] } : {}),
    ...(Object.keys(times).length > 0 ? { reportKeysChanged: times } : {})
  }
}
