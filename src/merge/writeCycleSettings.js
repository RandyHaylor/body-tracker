// The reverse of readCycleSettings.js. A setting that is undefined is left out.
//   settings: Map from the setting's name to its value
// Returns { isRemoved, cycleFields }.

export function writeCycleSettings(settings) {
  const cycleFields = {}
  const listedItems = []
  for (const [settingName, value] of settings) {
    if (value === undefined) continue
    const [fieldName, listedItem] = settingName.split(' ')
    if (listedItem) listedItems.push([fieldName, listedItem])
    else cycleFields[fieldName] = value
  }
  for (const [fieldName, listedItem] of listedItems) cycleFields[fieldName] = (cycleFields[fieldName] || []).concat([listedItem]).sort()
  const { isRemoved, ...otherFields } = cycleFields
  return { isRemoved: Boolean(isRemoved), cycleFields: otherFields }
}
