// An entry with the present names of its topic and details. It belongs to them by
// ID; the names are there for when the topic is not set up any more. A value left
// from a removed detail joins a detail that now has its name. What was logged stays.
//   topicDetails: the definitions of the topic's details

export function writeTopicNamesIntoEntry(userEntry, topic, topicDetails) {
  return {
    ...userEntry,
    topicId: topic.id,
    topicName: topic.name,
    details: (userEntry.details || []).map((loggedDetail) => {
      const presentDetail = topicDetails.find((oneDetail) => oneDetail.id === loggedDetail.detailId)
        || topicDetails.find((oneDetail) => oneDetail.name === loggedDetail.detailName)
      return presentDetail ? { ...loggedDetail, detailId: presentDetail.id, detailName: presentDetail.name } : loggedDetail
    })
  }
}
