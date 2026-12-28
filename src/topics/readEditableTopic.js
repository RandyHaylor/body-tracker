// A topic as the screens for creating one take it, a copy that can be changed.
// Each detail also has its id, the name its entries know it by (formerName), and
// what was turned on before the change (formerFields).

import { unflattenTrackedPropertyDefinitionListIntoNestedTopicTemplate } from './unflattenTrackedPropertyDefinitionListIntoNestedTopicTemplate.js'

export function readEditableTopic(topicId, userTopics) {
  const findDefinition = (definitionId) => userTopics.find((oneDefinition) => oneDefinition.id === definitionId)
  const { childPropertyIds, color } = findDefinition(topicId)
  const detailIds = childPropertyIds.filter(findDefinition)
  const topicTemplate = unflattenTrackedPropertyDefinitionListIntoNestedTopicTemplate(topicId, userTopics)
  return {
    ...topicTemplate,
    ...(color ? { color: { ...color } } : {}),
    children: topicTemplate.children.map((oneDetail, detailIndex) => ({
      ...oneDetail, id: detailIds[detailIndex], formerName: oneDetail.name, formerFields: structuredClone(oneDetail.enabledFields)
    }))
  }
}
