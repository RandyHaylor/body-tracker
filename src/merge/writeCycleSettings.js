// The reverse of readCycleSettings.js. A setting that is undefined is left out.
//   settings: Map from the setting's name to its value
// Returns { isRemoved, cycleFields }.

export function writeCycleSettings(settings) {
  const cycleFields = {}
  const partsOfSettings = []
  for (const [settingName, value] of settings) {
    if (value === undefined) continue
    const [fieldName, partName] = settingName.split(' ')
    if (partName) partsOfSettings.push([fieldName, partName, value])
    else cycleFields[fieldName] = value
  }
  for (const [fieldName, partName, value] of partsOfSettings) {
    cycleFields[fieldName] = Array.isArray(cycleFields[fieldName])
      ? cycleFields[fieldName].concat([partName]).sort()
      : { ...cycleFields[fieldName], [partName]: value }
  }
  const { isRemoved, ...otherFields } = cycleFields
  return { isRemoved: Boolean(isRemoved), cycleFields: otherFields }
}
