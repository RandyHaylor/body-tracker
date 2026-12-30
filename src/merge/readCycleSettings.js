// The settings of a cycle, each to be merged on its own:
//   - every field that is no record and no note about merging
//   - whether the cycle was removed with its data kept, as isRemoved
//   - each item of a list, as 'hiddenOverviewTopicIds t1', and of an object, such as
//     each color picked, as 'pickedColors period'
// Returns a Map from the setting's name to its value. See writeCycleSettings.js.

const NO_SETTINGS = [
  'id', 'createdAt', 'createdFromPreset', 'formerIds', 'fieldsChanged', 'keptAfter', 'notSeenAtRemoval', 'waitsForAnswer', 'periods'
]
const LISTS_OF_SETTINGS = ['hiddenOverviewTopicIds']
const GROUPS_OF_SETTINGS = ['pickedColors', 'wordSwaps']

export function readCycleSettings(cycle, isRemoved) {
  return new Map(Object.entries({ ...cycle, isRemoved })
    .filter(([fieldName]) => !NO_SETTINGS.includes(fieldName))
    .flatMap(([fieldName, value]) => {
      if (LISTS_OF_SETTINGS.includes(fieldName)) return [[fieldName, []], ...(value || []).map((oneItem) => [fieldName + ' ' + oneItem, true])]
      if (GROUPS_OF_SETTINGS.includes(fieldName)) return [[fieldName, {}], ...Object.entries(value || {}).map(([itemName, itemValue]) => [fieldName + ' ' + itemName, itemValue])]
      return [[fieldName, value]]
    }))
}
