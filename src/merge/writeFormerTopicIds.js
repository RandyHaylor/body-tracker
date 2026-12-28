// The merged topics, with what later merges need to know about those that became one:
//   formerIds:     former IDs of the topic
//   joinedDetails: of its details, also of removed ones, as 'former present'
//   topics: [{ id, definitions }]; topicIds, detailIds: see createIdJoiner.js
// Returns userTopics.

export function writeFormerTopicIds(topics, topicIds, detailIds) {
  return topics.flatMap(({ definitions: [{ formerIds: unusedIds, joinedDetails: unusedDetails, ...topic }, ...details] }) => {
    const knownDetailIds = new Set(details.map((oneDetail) => oneDetail.id).concat(Object.keys(topic.fieldsChanged || {}).map((settingName) => settingName.split(' ')[0])))
    const formerIds = topicIds.listFormerIds(topic.id)
    const joinedDetails = detailIds.listFormerIds().filter((formerId) => knownDetailIds.has(detailIds.readPresentId(formerId)))
      .map((formerId) => formerId + ' ' + detailIds.readPresentId(formerId))
    return [{ ...topic, ...(formerIds.length > 0 ? { formerIds } : {}), ...(joinedDetails.length > 0 ? { joinedDetails } : {}) }, ...details]
  })
}
