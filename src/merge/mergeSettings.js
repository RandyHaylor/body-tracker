// Merges settings that count separately: of each, the one changed later stays, and
// one that was never changed gives way to one that was. With the same time the content
// decides, so that every device picks the same one, and what is there wins over what
// is not.
//   oneSide, otherSide: {
//     settings: Map from the setting's name to its value,
//     readTime(settingName): when it was changed, '' if never,
//     timedNames: the settings that have a time. One without a value was removed }
// Returns { settings: Map, times: { [settingName]: time } }, sorted by name.

export function mergeSettings(oneSide, otherSide) {
  const readRank = ({ settings, readTime }, settingName) => {
    const value = settings.get(settingName)
    return readTime(settingName) + ' ' + (value === undefined ? '' : JSON.stringify(value))
  }
  const settingNames = new Set([oneSide, otherSide].flatMap(({ settings, timedNames }) => [...settings.keys(), ...timedNames]))
  const mergedSettings = new Map()
  const times = {}
  for (const settingName of [...settingNames].sort()) {
    const winner = readRank(oneSide, settingName) >= readRank(otherSide, settingName) ? oneSide : otherSide
    const value = winner.settings.get(settingName)
    if (value !== undefined) mergedSettings.set(settingName, value)
    if (winner.readTime(settingName)) times[settingName] = winner.readTime(settingName)
  }
  return { settings: mergedSettings, times }
}
