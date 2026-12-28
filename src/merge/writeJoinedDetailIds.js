// A topic with the present IDs of its details, where some became one. These cannot be
// in one topic twice, so each gets a version of the topic, and the versions are merged.
//   topic: { id, changed, definitions }, see listTopicsWithDetails.js
//   detailIds: see createIdJoiner.js

import { mergeTopicVersions } from './mergeTopicVersions.js'

const readPartName = (settingName) => settingName.split(' ')[0]

export function writeJoinedDetailIds({ id: topicId, changed, definitions: [topic, ...details] }, detailIds) {
  const times = Object.entries(topic.fieldsChanged || {})
  const sameDetailIds = new Map()
  for (const anyId of new Set([...details.map((oneDetail) => oneDetail.id), ...times.map(([settingName]) => readPartName(settingName))])) {
    const presentId = detailIds.readPresentId(anyId)
    sameDetailIds.set(presentId, (sameDetailIds.get(presentId) || []).concat([anyId]))
  }

  function buildVersion(versionIndex) {
    const isInVersion = (anyId) => anyId === 'topic' || sameDetailIds.get(detailIds.readPresentId(anyId))[versionIndex] === anyId
    const versionDetails = details.filter((oneDetail) => isInVersion(oneDetail.id)).map((oneDetail) => ({ ...oneDetail, id: detailIds.readPresentId(oneDetail.id) }))
    const fieldsChanged = Object.fromEntries(times.filter(([settingName]) => isInVersion(readPartName(settingName))).map(([settingName, changedTime]) => {
      const [partName, ...fieldNames] = settingName.split(' ')
      return [[detailIds.readPresentId(partName), ...fieldNames].join(' '), changedTime]
    }))
    const versionTopic = { ...topic, childPropertyIds: versionDetails.map((oneDetail) => oneDetail.id), ...(times.length > 0 ? { fieldsChanged } : {}) }
    return { id: topicId, changed, definitions: [versionTopic, ...versionDetails] }
  }
  const versionCount = Math.max(1, ...[...sameDetailIds.values()].map((sameIds) => sameIds.length))
  return Array.from({ length: versionCount }, (unusedValue, versionIndex) => buildVersion(versionIndex)).reduce(mergeTopicVersions)
}
