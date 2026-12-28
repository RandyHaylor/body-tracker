// An entry of a topic that was changed, with the topic's present names, color and
// details. What was logged stays: a detail, number or text that the topic no
// longer has remains in this entry's copy of the topic if the entry has data for
// it, so it can still be changed there.
//   topicTemplate:      the present topic, as unflatten… returns it
//   topicColorHex:      undefined to keep the entry's color
//   presentDetailNames: Map from former to present names of details

import { readTopicTemplateOfEntry } from './readTopicTemplateOfEntry.js'

const NO_FIELDS = { numeric: { enabled: false, defaultValue: 0 }, text: { enabled: false, defaultValue: '' } }

export function carryTopicChangesIntoEntry(userEntry, { topicTemplate, topicColorHex, presentDetailNames }) {
  const readPresentName = (detailName) => presentDetailNames.get(detailName) ?? detailName
  const details = (userEntry.details || []).map((oneDetail) => ({ ...oneDetail, detailName: readPresentName(oneDetail.detailName) }))
  const formerDetails = readTopicTemplateOfEntry(userEntry).children
  const detailTemplates = topicTemplate.children.map((oneDetail) => ({ ...oneDetail, enabledFields: { ...oneDetail.enabledFields } }))

  for (const { detailName, numericValue, textValue, unit } of details) {
    const formerFields = formerDetails.find((oneDetail) => readPresentName(oneDetail.name) === detailName)?.enabledFields || NO_FIELDS
    let detailTemplate = detailTemplates.find((oneDetail) => oneDetail.name === detailName)
    if (!detailTemplate) {
      detailTemplate = { name: detailName, enabledFields: { ...formerFields } }
      detailTemplates.push(detailTemplate)
    }
    const { enabledFields } = detailTemplate
    if (typeof numericValue === 'number' && !enabledFields.numeric.enabled) {
      enabledFields.numeric = { ...formerFields.numeric, enabled: true, ...(unit ? { isTemperature: true } : {}) }
    }
    if (textValue && !enabledFields.text.enabled) enabledFields.text = { ...formerFields.text, enabled: true }
  }

  return {
    ...userEntry,
    topicName: topicTemplate.name,
    ...(topicColorHex ? { topicColor: topicColorHex } : {}),
    topicDefinitionJson: JSON.stringify({ ...topicTemplate, children: detailTemplates }),
    details
  }
}
