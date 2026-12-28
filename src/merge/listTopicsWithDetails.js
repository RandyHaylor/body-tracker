// Each topic with its details, as one thing to merge:
//   [{ id, changed, definitions: [the topic, ...its details, in their order] }]

import { filterRootTopicsFromUserTopicList } from '../topics/filterRootTopicsFromUserTopicList.js'

export function listTopicsWithDetails(userTopics) {
  const definitionsById = new Map((userTopics || []).map((oneDefinition) => [oneDefinition.id, oneDefinition]))
  return filterRootTopicsFromUserTopicList(userTopics).map((oneTopic) => ({
    id: oneTopic.id,
    changed: oneTopic.changed,
    definitions: [oneTopic, ...(oneTopic.childPropertyIds || []).map((detailId) => definitionsById.get(detailId)).filter(Boolean)]
  }))
}
