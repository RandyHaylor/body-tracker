// The reverse of readTopicSettings.js.
//   detailIds: which details, in which order
// Returns the definitions of the topic, without what is no setting.

export function writeTopicSettings(settings, topicId, detailIds) {
  function writeFields(partName) {
    const fields = {}
    for (const [settingName, value] of settings) {
      const [settingPart, fieldName, enabledField] = settingName.split(' ')
      if (settingPart !== partName || fieldName === 'present') continue
      if (enabledField) fields.enabledFields = { ...fields.enabledFields, [enabledField]: value }
      else fields[fieldName] = value
    }
    return fields
  }
  return [
    { id: topicId, depth: 0, childPropertyIds: detailIds, ...writeFields('topic') },
    ...detailIds.map((detailId) => ({ id: detailId, depth: 1, childPropertyIds: [], ...writeFields(detailId) }))
  ]
}
