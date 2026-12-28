// Topics with the same name become one, with the details of both, and so do two details
// of a topic with the same name (as in version 1; user, 2026-12-27). What counts is the
// name after the merge: one that a device renamed is no longer the one it was. A topic
// that waits for the user's decision is not joined.
//   deletedRecords: of both sides, already merged
// Returns { sides: both sides with the same IDs for the same topics and details,
//           deletedRecords, topicIds, detailIds (see createIdJoiner.js) }.

import { createIdJoiner } from './createIdJoiner.js'
import { mergeDeletedRecords } from './mergeDeletedRecords.js'
import { mergeTopics } from './mergeTopics.js'
import { writeJoinedTopicIds } from './writeJoinedTopicIds.js'

function joinSameNamed(definitions, idJoiner) {
  const idsByName = new Map()
  for (const { id: definitionId, name } of definitions) {
    if (idsByName.has(name)) idJoiner.join(idsByName.get(name), definitionId)
    else idsByName.set(name, definitionId)
  }
}

export function joinTopics(bothSides, deletedRecords) {
  const topicIds = createIdJoiner()
  const detailIds = createIdJoiner()
  const topicDeletions = deletedRecords.filter((oneDeletion) => oneDeletion.kind === 'topic')
  for (const { id: topicId, formerIds = [], joinedDetails = [] } of bothSides.flatMap((oneSide) => oneSide.userTopics || []).concat(topicDeletions)) {
    for (const formerId of formerIds) topicIds.join(topicId, formerId)
    for (const joinedDetail of joinedDetails) detailIds.join(...joinedDetail.split(' '))
  }

  function writeDeletion(oneDeletion) {
    const presentId = topicIds.readPresentId(oneDeletion.id)
    const formerIds = topicIds.listFormerIds(presentId)
    return oneDeletion.kind === 'topic' && formerIds.length > 0 ? { ...oneDeletion, id: presentId, formerIds } : oneDeletion
  }
  for (;;) {
    const joinedCount = topicIds.listFormerIds().length + detailIds.listFormerIds().length
    const sides = bothSides.map((oneSide) => writeJoinedTopicIds(oneSide, topicIds, detailIds))
    const presentDeletions = mergeDeletedRecords(deletedRecords.map(writeDeletion), [])
    const deletionsById = new Map(presentDeletions.map((oneDeletion) => [oneDeletion.id, oneDeletion]))
    const mergedTopics = mergeTopics(sides[0].userTopics, sides[1].userTopics, deletionsById)
    const decidedTopics = mergedTopics.filter((oneTopic) => (oneTopic.definitions[0].keptAfter || '') >= (deletionsById.get(oneTopic.id)?.deletedAt || ''))
    joinSameNamed(decidedTopics.map((oneTopic) => oneTopic.definitions[0]), topicIds)
    for (const { definitions: [, ...details] } of mergedTopics) joinSameNamed(details, detailIds)
    if (topicIds.listFormerIds().length + detailIds.listFormerIds().length === joinedCount) return { sides, deletedRecords: presentDeletions, topicIds, detailIds }
  }
}
