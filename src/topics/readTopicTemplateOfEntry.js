// The topic as it is kept with an entry (topicDefinitionJson). Always has a list
// of details, empty if the copy can't be read.

export function readTopicTemplateOfEntry(userEntry) {
  let topicTemplate = null
  try {
    topicTemplate = JSON.parse(userEntry.topicDefinitionJson)
  } catch {
    // Stays empty.
  }
  return { ...topicTemplate, children: Array.isArray(topicTemplate?.children) ? topicTemplate.children : [] }
}
