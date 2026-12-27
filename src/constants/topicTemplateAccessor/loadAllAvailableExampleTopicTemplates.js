// Returns the user-facing example topic templates (everything in
// topicTemplates.json except the reserved "default" entry). Each entry is
// returned as { exampleTopicTemplateName, exampleTopicTemplate }. Mirrors v1
// src/constants/topicTemplateAccessor.ts (`getTopicTemplateNames` filtered
// the same way). Each template is a copy, so editing it leaves the example alone.

import topicTemplatesJsonContents from '../topicTemplates.json' with { type: 'json' }

const RESERVED_DEFAULT_TEMPLATE_KEY = 'default'

export function loadAllAvailableExampleTopicTemplates() {
  const collectedExampleTopicTemplates = []
  for (const oneTemplateKey of Object.keys(topicTemplatesJsonContents)) {
    if (oneTemplateKey === RESERVED_DEFAULT_TEMPLATE_KEY) continue
    collectedExampleTopicTemplates.push({
      exampleTopicTemplateName: oneTemplateKey,
      exampleTopicTemplate: structuredClone(topicTemplatesJsonContents[oneTemplateKey])
    })
  }
  return collectedExampleTopicTemplates
}
