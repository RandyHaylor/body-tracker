// When each choice of the doctor report was last left out or taken in again.
// Returns { [reportKey]: time }, or undefined if there never was a choice.

import { readNextChangeTime } from './readNextChangeTime.js'

export function noteChangesInReportKeys(formerUserData, changedUserData, currentTime) {
  const [formerKeys, presentKeys] = [formerUserData, changedUserData].map((userData) => new Set(userData.reportKeysLeftOut || []))
  const { reportKeysChanged } = changedUserData
  const switchedKeys = [...new Set([...formerKeys, ...presentKeys])].filter((oneKey) => formerKeys.has(oneKey) !== presentKeys.has(oneKey))
  if (switchedKeys.length === 0) return reportKeysChanged
  return { ...reportKeysChanged, ...Object.fromEntries(switchedKeys.map((oneKey) => [oneKey, readNextChangeTime(reportKeysChanged?.[oneKey], currentTime)])) }
}
