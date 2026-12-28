// Change times for the topics. A topic and its details are one record with one change
// time, and fieldsChanged holds that of each setting (see readTopicSettings.js), so
// that changes made on two devices both survive a merge.
// Returns { userTopics, deletedRecords: the new ones }.

import { listTopicsWithDetails } from './listTopicsWithDetails.js'
import { noteChangesInRecords } from './noteChangesInRecords.js'
import { readTopicSettings } from './readTopicSettings.js'
import { writeInFixedOrder } from './writeInFixedOrder.js'

const PRESENT_ENDING = ' present'
const readPartName = (settingName) => settingName.split(' ')[0]

function listChangedSettings(formerSettings, presentSettings) {
  const changedNames = [...new Set([...formerSettings.keys(), ...presentSettings.keys()])]
    .filter((settingName) => writeInFixedOrder(formerSettings.get(settingName)) !== writeInFixedOrder(presentSettings.get(settingName)))
  // Of a removed detail, only that it is gone counts.
  const removedParts = changedNames.filter((settingName) => settingName.endsWith(PRESENT_ENDING) && !presentSettings.has(settingName)).map(readPartName)
  return changedNames.filter((settingName) => settingName.endsWith(PRESENT_ENDING) || !removedParts.includes(readPartName(settingName)))
}

export function noteChangesInTopics(formerUserTopics, changedUserTopics, { formerDeletedRecords, currentTime }) {
  const [formerRecords, changedRecords] = [formerUserTopics, changedUserTopics].map((userTopics) => listTopicsWithDetails(userTopics)
    .map((oneTopic) => ({ ...oneTopic.definitions[0], settings: readTopicSettings(oneTopic.definitions) })))
  const { records, deletedRecords } = noteChangesInRecords({
    kind: 'topic', formerRecords, changedRecords, formerDeletedRecords, currentTime,
    readContent: ({ settings, childPropertyIds }) => ({ childPropertyIds, settings: [...settings].sort(([leftName], [rightName]) => (leftName < rightName ? -1 : 1)) })
  })

  const formerSettingsById = new Map(formerRecords.map((oneTopic) => [oneTopic.id, oneTopic.settings]))
  const broughtTimesById = new Map(changedRecords.map((oneTopic) => [oneTopic.id, oneTopic.changed]))
  const notedTopics = new Map(records.map(({ settings, ...oneTopic }) => {
    const wasThere = formerSettingsById.has(oneTopic.id)
    // One that was deleted and is back counts as changed in everything.
    const isChangedNow = oneTopic.changed !== broughtTimesById.get(oneTopic.id) && (wasThere || oneTopic.keptAfter !== undefined)
    const changedNames = isChangedNow ? listChangedSettings(formerSettingsById.get(oneTopic.id) || new Map(), settings) : []
    if (changedNames.length === 0) return [oneTopic.id, oneTopic]
    const changedTimes = Object.fromEntries(changedNames.map((settingName) => [settingName, oneTopic.changed]))
    return [oneTopic.id, { ...oneTopic, fieldsChanged: { ...oneTopic.fieldsChanged, ...changedTimes } }]
  }))
  return { userTopics: (changedUserTopics || []).map((oneDefinition) => notedTopics.get(oneDefinition.id) || oneDefinition), deletedRecords }
}
