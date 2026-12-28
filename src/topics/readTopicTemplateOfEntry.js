// The topic as it is kept with an entry (topicDefinitionJson). Always has a list
// of details, empty if the copy can't be read. Each detail has a name and complete
// enabledFields, also if an imported copy is damaged.

const NO_FIELDS = { numeric: { enabled: false, defaultValue: 0 }, text: { enabled: false, defaultValue: '' } }

export function readTopicTemplateOfEntry(userEntry) {
  let topicTemplate = null
  try {
    topicTemplate = JSON.parse(userEntry.topicDefinitionJson)
  } catch {
    // Stays empty.
  }
  const storedDetails = Array.isArray(topicTemplate?.children) ? topicTemplate.children : []
  return {
    ...topicTemplate,
    children: storedDetails.filter((oneDetail) => oneDetail && typeof oneDetail.name === 'string' && oneDetail.name).map((oneDetail) => ({
      ...oneDetail,
      enabledFields: {
        numeric: { ...NO_FIELDS.numeric, ...oneDetail.enabledFields?.numeric },
        text: { ...NO_FIELDS.text, ...oneDetail.enabledFields?.text }
      }
    }))
  }
}
