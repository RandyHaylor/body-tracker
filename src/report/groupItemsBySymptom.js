// Listed items (see listOverviewItems) as one list for each symptom or topic, in the order
// in which these first appear.

export function groupItemsBySymptom(listedItems) {
  const itemsByKey = new Map()
  for (const oneItem of listedItems) {
    if (!itemsByKey.has(oneItem.symptomKey)) itemsByKey.set(oneItem.symptomKey, [])
    itemsByKey.get(oneItem.symptomKey).push(oneItem)
  }
  return [...itemsByKey.values()]
}
