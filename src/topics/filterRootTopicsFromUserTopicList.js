// Filters a flat user-topic list down to root-level entries (depth === 0).
// Mirrors v1 src/topics/rootTopicFilter.ts (filterRootTopics).
// HomeScreen consumes the result via applicationState.rootTopics.

export function filterRootTopicsFromUserTopicList(userTopicList) {
  if (!Array.isArray(userTopicList)) return []
  return userTopicList.filter(function isRootTopic(topic) {
    return topic && topic.depth === 0
  })
}
