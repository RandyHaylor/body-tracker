// The settings of a cycle, each to be merged on its own:
//   - every field that is no record and no note about merging
//   - whether the cycle was removed with its data kept, as isRemoved
//   - each date of a list like removedPredictions, as 'removedPredictions 2027-01-05'
// Returns a Map from the setting's name to its value. See writeCycleSettings.js.

const NO_SETTINGS = [
  'id', 'createdAt', 'createdFromPreset', 'formerIds', 'fieldsChanged', 'keptAfter', 'notSeenAtRemoval', 'waitsForAnswer', 'periods', 'breaks'
]
const LISTS_OF_SETTINGS = ['removedPredictions', 'hiddenOverviewTopicIds', 'closeStartDatesKept']

export function readCycleSettings(cycle, isRemoved) {
  return new Map(Object.entries({ ...cycle, isRemoved })
    .filter(([fieldName]) => !NO_SETTINGS.includes(fieldName))
    .flatMap(([fieldName, value]) => (LISTS_OF_SETTINGS.includes(fieldName)
      ? [[fieldName, []], ...(value || []).map((oneItem) => [fieldName + ' ' + oneItem, true])]
      : [[fieldName, value]])))
}
