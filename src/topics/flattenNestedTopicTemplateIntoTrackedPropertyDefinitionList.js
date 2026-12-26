// Pre-order flattens a nested TrackedTopicTemplate into a flat list of
// TrackedPropertyDefinition records. Each node receives a fresh ID from
// the injected `generateId` callback. Root sits at depth 0; immediate
// children sit at depth 1. Color is preserved on the root only (schema
// disallows it on detail children).

export function flattenNestedTopicTemplateIntoTrackedPropertyDefinitionList(
  template,
  generateId
) {
  const flattenedDefinitions = []

  const rootId = generateId()
  const rootDefinition = {
    id: rootId,
    depth: 0,
    name: template.name,
    childPropertyIds: [],
    eventWithDuration: template.eventWithDuration,
    enabledFields: template.enabledFields,
    ...(template.color ? { color: template.color } : {})
  }
  flattenedDefinitions.push(rootDefinition)

  rootDefinition.childPropertyIds = (template.children || []).map((childTemplate) => {
    const childId = generateId()
    flattenedDefinitions.push({
      id: childId,
      depth: 1,
      name: childTemplate.name,
      childPropertyIds: [],
      eventWithDuration: false,
      enabledFields: childTemplate.enabledFields
    })
    return childId
  })

  return flattenedDefinitions
}
