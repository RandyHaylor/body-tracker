// The name of something logged in a cycle: the person's own word if there is one.
//   cycleWords: see readCycleWords

import CYCLE_ITEM_DEFINITIONS from '../../../policy/cycleItems.json' with { type: 'json' }

export function readSymptomLabel(itemName, cycleWords) {
  return cycleWords[itemName] || (CYCLE_ITEM_DEFINITIONS[itemName] || { label: itemName }).label
}
