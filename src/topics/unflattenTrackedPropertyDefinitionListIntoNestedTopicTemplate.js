// Inverse of flattenNestedTopicTemplateIntoTrackedPropertyDefinitionList.
// Given a root definition id and the full flat list of TrackedPropertyDefinition
// records, rebuild the nested TrackedTopicTemplate (no IDs, children inlined).
// Note: round-tripping flatten -> unflatten -> flatten regenerates IDs each
// time; the nested template form is structurally identical apart from IDs.

import { clampAutoEndMinutes } from './clampAutoEndMinutes.js'

export function unflattenTrackedPropertyDefinitionListIntoNestedTopicTemplate(
  rootPropertyId,
  allDefinitions
) {
  const definitionsByPropertyId = new Map(
    allDefinitions.map((definition) => [definition.id, definition])
  )

  const rootDefinition = definitionsByPropertyId.get(rootPropertyId)
  if (!rootDefinition) {
    throw new Error(`Topic with ID "${rootPropertyId}" not found`)
  }

  const childDetailTemplates = rootDefinition.childPropertyIds
    .map((childPropertyId) => definitionsByPropertyId.get(childPropertyId))
    .filter((childDefinition) => childDefinition !== undefined)
    .map((childDefinition) => ({
      name: childDefinition.name,
      enabledFields: {
        numeric: { ...childDefinition.enabledFields.numeric },
        text: { ...childDefinition.enabledFields.text }
      }
    }))

  return {
    name: rootDefinition.name,
    eventWithDuration: rootDefinition.eventWithDuration,
    autoEndMinutes: clampAutoEndMinutes(rootDefinition.autoEndMinutes),
    enabledFields: {
      numeric: { ...rootDefinition.enabledFields.numeric },
      text: { ...rootDefinition.enabledFields.text }
    },
    children: childDetailTemplates
  }
}
