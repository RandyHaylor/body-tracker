// Two versions of one topic. Its name, its color, each detail and what a detail takes
// count separately, so changes made on two devices both stay (user, 2026-12-27). Only
// where both changed the same thing, the later change wins. A detail that was removed
// on one device and changed later on the other stays.
//   oneTopic, otherTopic: { id, changed, definitions }, see listTopicsWithDetails.js

import { mergeSettings } from './mergeSettings.js'
import { readLatestKeptAfter } from './readLatestKeptAfter.js'
import { readTopicSettings } from './readTopicSettings.js'
import { writeTopicSettings } from './writeTopicSettings.js'

const PRESENT_ENDING = ' present'

function readSide({ definitions }) {
  const settings = readTopicSettings(definitions)
  const { fieldsChanged = {} } = definitions[0]
  function readTime(settingName) {
    if (!settingName.endsWith(PRESENT_ENDING) || !settings.has(settingName)) return fieldsChanged[settingName] || ''
    const partStart = settingName.slice(0, -PRESENT_ENDING.length) + ' '
    return Object.keys(fieldsChanged).filter((oneName) => oneName.startsWith(partStart)).map((oneName) => fieldsChanged[oneName]).sort().at(-1) || ''
  }
  return { settings, readTime, timedNames: Object.keys(fieldsChanged) }
}

export function mergeTopicVersions(oneTopic, otherTopic) {
  const { settings, times } = mergeSettings(readSide(oneTopic), readSide(otherTopic))
  function isStillMeant(settingName) {
    const [partName, fieldName] = settingName.split(' ')
    return partName === 'topic' || fieldName === 'present' || settings.has(partName + PRESENT_ENDING)
  }
  // The order of the later version, then what only the other one has.
  const versions = [oneTopic, otherTopic].map(({ changed = '', definitions }) => ({ changed, detailIds: definitions.slice(1).map((oneDetail) => oneDetail.id) }))
    .sort((leftVersion, rightVersion) => (JSON.stringify(leftVersion) > JSON.stringify(rightVersion) ? -1 : 1))
  const detailIds = [...new Set(versions.flatMap((oneVersion) => oneVersion.detailIds))].filter((detailId) => settings.has(detailId + PRESENT_ENDING))
  const fieldsChanged = Object.fromEntries(Object.entries(times).filter(([settingName]) => isStillMeant(settingName)))
  const [topic, ...details] = writeTopicSettings(settings, oneTopic.id, detailIds)
  const [{ changed }] = versions
  return {
    id: oneTopic.id,
    changed,
    definitions: [{
      ...topic,
      changed,
      ...(Object.keys(fieldsChanged).length > 0 ? { fieldsChanged } : {}),
      ...readLatestKeptAfter(oneTopic.definitions[0], otherTopic.definitions[0])
    }, ...details]
  }
}
