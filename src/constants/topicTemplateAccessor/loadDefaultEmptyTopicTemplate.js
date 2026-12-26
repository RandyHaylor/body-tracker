// Returns a fresh deep clone of the reserved "default" entry in
// topicTemplates.json. Used by CreateImportTopic when the user clicks
// "Create New Topic" — gives them a starter template they can edit safely
// without mutating the JSON module.

import topicTemplatesJsonContents from '../topicTemplates.json' with { type: 'json' }

const RESERVED_DEFAULT_TEMPLATE_KEY = 'default'

export function loadDefaultEmptyTopicTemplate() {
  const sourceDefaultTemplate = topicTemplatesJsonContents[RESERVED_DEFAULT_TEMPLATE_KEY]
  return JSON.parse(JSON.stringify(sourceDefaultTemplate))
}
