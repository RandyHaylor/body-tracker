// The color to show an entry in, as #rrggbb. undefined if its topic is not set up:
// the color is only a display option of the topic (user, 2026-12-27).

const FALLBACK_TOPIC_COLOR_HEX = '#764ba2'

export function readTopicColorOfEntry(userEntry, userTopics) {
  const topic = userTopics.find((oneTopic) => oneTopic.id === userEntry.topicId)
  return topic && (topic.color?.hex || FALLBACK_TOPIC_COLOR_HEX)
}
