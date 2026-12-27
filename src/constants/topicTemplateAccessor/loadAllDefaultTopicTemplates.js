// Returns the default templates a topic can start from (everything in
// topicTemplates.json except the reserved "default" entry, the empty new topic)
// as { templateName, template }. Mirrors v1 src/constants/topicTemplateAccessor.ts
// (`getTopicTemplateNames` filtered the same way). Each template is a copy, so
// editing it leaves the default alone.

import topicTemplatesJsonContents from '../topicTemplates.json' with { type: 'json' }

const RESERVED_DEFAULT_TEMPLATE_KEY = 'default'

export function loadAllDefaultTopicTemplates() {
  return Object.entries(topicTemplatesJsonContents)
    .filter(([templateName]) => templateName !== RESERVED_DEFAULT_TEMPLATE_KEY)
    .map(([templateName, template]) => ({ templateName, template: structuredClone(template) }))
}
