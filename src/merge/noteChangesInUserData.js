// The one place that notes what the user changed: which records are new or changed,
// and when, and which were deleted. Every save of a change goes through it, so no
// screen has to think of it. Merging relies on these times.
//   formerUserData:  as it was before the change
//   changedUserData: as the screen wants it saved
// Returns the user data to save.

import { noteChangesInAppSettings } from './noteChangesInAppSettings.js'
import { noteChangesInCycleSymptoms } from './noteChangesInCycleSymptoms.js'
import { noteChangesInCycles } from './noteChangesInCycles.js'
import { noteChangesInRecords } from './noteChangesInRecords.js'
import { noteChangesInReportKeys } from './noteChangesInReportKeys.js'
import { noteChangesInTopics } from './noteChangesInTopics.js'
import { refreshNamesInEntries } from './refreshNamesInEntries.js'
import { writeTopicChangesIntoFormerEntries } from './writeTopicChangesIntoFormerEntries.js'

const readArrayOrEmpty = (maybeArray) => (Array.isArray(maybeArray) ? maybeArray : [])

// Which topic the entry belongs to, its names and its end limit follow the topic.
// Hiding it from the active ones says nothing about what was logged.
function readLoggedContent({ topicId, topicName, namesFrom, autoEndMinutes, isHiddenFromOpenList, details, ...loggedFields }) {
  return { ...loggedFields, details: readArrayOrEmpty(details).map(({ detailName, ...loggedDetail }) => loggedDetail) }
}

export function noteChangesInUserData(formerUserData, changedUserData, { currentTime, generateIdentifier }) {
  const formerDeletedRecords = readArrayOrEmpty(formerUserData.deletedRecords)
  const topicChanges = noteChangesInTopics(formerUserData.userTopics, changedUserData.userTopics, { formerDeletedRecords, currentTime })
  const { userTopics } = topicChanges

  const entryChanges = noteChangesInRecords({
    kind: 'entry', currentTime, formerDeletedRecords, readContent: readLoggedContent,
    formerRecords: writeTopicChangesIntoFormerEntries(readArrayOrEmpty(formerUserData.userEntries), readArrayOrEmpty(changedUserData.userEntries), userTopics),
    changedRecords: readArrayOrEmpty(changedUserData.userEntries)
  })
  const symptomChanges = noteChangesInCycleSymptoms(formerUserData, changedUserData, { formerDeletedRecords, currentTime })
  const { userCycles, removedCycles, deletedRecords: cycleDeletions } = noteChangesInCycles(formerUserData, changedUserData, { currentTime, generateIdentifier })

  const reportKeysChanged = noteChangesInReportKeys(formerUserData, changedUserData, currentTime)
  const appSettingsChanged = noteChangesInAppSettings(formerUserData, changedUserData, currentTime)

  // What a merge deleted has its record already.
  const knownDeletedRecords = readArrayOrEmpty(changedUserData.deletedRecords)
  const formerDeletions = new Set(formerDeletedRecords)
  const mergedDeletionIds = new Set(knownDeletedRecords.filter((oneDeletion) => !formerDeletions.has(oneDeletion)).map((oneDeletion) => oneDeletion.id))
  const newDeletions = [topicChanges, entryChanges, symptomChanges].flatMap((oneChange) => oneChange.deletedRecords)
    .concat(cycleDeletions).filter((oneDeletion) => !mergedDeletionIds.has(oneDeletion.id))
  const newlyDeletedIds = new Set(newDeletions.map((oneDeletion) => oneDeletion.id))

  return {
    ...changedUserData,
    userTopics,
    userEntries: refreshNamesInEntries(entryChanges.records, userTopics),
    userCycles,
    removedCycles,
    cycleEntries: symptomChanges.cycleEntries,
    deletedRecords: knownDeletedRecords.filter((oneDeletion) => !newlyDeletedIds.has(oneDeletion.id)).concat(newDeletions),
    ...(reportKeysChanged ? { reportKeysChanged } : {}),
    ...(appSettingsChanged ? { appSettingsChanged } : {})
  }
}
