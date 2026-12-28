// Merges the topics of both sides, each with its details (see mergeTopicVersions.js).
// Returns [{ id, changed, definitions }].

import { listTopicsWithDetails } from './listTopicsWithDetails.js'
import { mergeRecords } from './mergeRecords.js'
import { mergeTopicVersions } from './mergeTopicVersions.js'

export function mergeTopics(oneUserTopics, otherUserTopics, deletionsById) {
  return mergeRecords(listTopicsWithDetails(oneUserTopics), listTopicsWithDetails(otherUserTopics), deletionsById, mergeTopicVersions)
}
