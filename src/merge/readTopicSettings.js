// Everything of a topic that counts separately in a merge: its name, its color, and so
// on, and the same for each detail. Whether it takes numbers and whether it takes text
// are two things.
//   definitions: the topic, then its details
// Returns a Map like { 'topic name': 'Migraine', 'd1 present': true, 'd1 name': 'Pain',
// 'd1 enabledFields numeric': {...} }. See writeTopicSettings.js.

const NO_SETTINGS = ['id', 'depth', 'childPropertyIds', 'changed', 'fieldsChanged', 'keptAfter', 'formerIds', 'joinedDetails', 'enabledFields']

export function readTopicSettings(definitions) {
  return new Map(definitions.flatMap((oneDefinition) => {
    const isDetail = oneDefinition.depth > 0
    const partName = isDetail ? oneDefinition.id : 'topic'
    return [
      ...(isDetail ? [[partName + ' present', true]] : []),
      ...Object.entries(oneDefinition).filter(([fieldName]) => !NO_SETTINGS.includes(fieldName)).map(([fieldName, value]) => [partName + ' ' + fieldName, value]),
      ...Object.entries(oneDefinition.enabledFields || {}).map(([fieldName, value]) => [partName + ' enabledFields ' + fieldName, value])
    ]
  }))
}
