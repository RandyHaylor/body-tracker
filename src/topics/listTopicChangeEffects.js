// What saving a changed topic does to entries that were already logged. Empty if
// nothing that has data was changed.
//   editedTopic: from readEditableTopic, then changed
// Returns, in this order, any of:
//   { effect: 'topicRenamed',     formerName, presentName, entryCount }
//   { effect: 'topicNameInUse',   presentName, entryCount }   entries left from a removed topic
//   { effect: 'detailRenamed',    formerName, presentName, entryCount }
//   { effect: 'numberTurnedOff' | 'textTurnedOff', presentName, entryCount }
//   { effect: 'detailChanged',    presentName, entryCount }   only for new entries
//   { effect: 'detailNameInUse',  presentName, entryCount }   values left from a removed detail
//   { effect: 'detailRemoved',    formerName, entryCount }
//   { effect: 'endLimitChanged',  autoEndMinutes, entryCount, endingCount }

import { readTopicEntryTimes } from './readTopicEntryTimes.js'

export function listTopicChangeEffects({ userTopics, userEntries = [] }, topicId, editedTopic, currentTime) {
  const formerTopic = userTopics.find((oneTopic) => oneTopic.id === topicId)
  const topicEntries = userEntries.filter((oneEntry) => oneEntry.topicName === formerTopic.name)
  const countEntriesWith = (checkDetail) => topicEntries.filter((oneEntry) => (oneEntry.details || []).some(checkDetail)).length
  const countEntriesWithName = (detailName) => countEntriesWith((oneDetail) => oneDetail.detailName === detailName)
  const effects = []
  function addEffect(effect, effectFields) {
    if (effectFields.entryCount > 0) effects.push({ effect, ...effectFields })
  }

  if (editedTopic.name !== formerTopic.name) {
    addEffect('topicRenamed', { formerName: formerTopic.name, presentName: editedTopic.name, entryCount: topicEntries.length })
    addEffect('topicNameInUse', {
      presentName: editedTopic.name, entryCount: userEntries.filter((oneEntry) => oneEntry.topicName === editedTopic.name).length
    })
  }

  const keptFormerNames = editedTopic.children.map((oneDetail) => oneDetail.formerName).filter((oneName) => oneName !== undefined)
  for (const { name: presentName, formerName, enabledFields, formerFields } of editedTopic.children) {
    if (formerName !== undefined) {
      const entryCount = countEntriesWithName(formerName)
      const hasFormerName = (oneDetail) => oneDetail.detailName === formerName
      if (presentName !== formerName) addEffect('detailRenamed', { formerName, presentName, entryCount })
      const effectCountBefore = effects.length
      if (formerFields.numeric.enabled && !enabledFields.numeric.enabled) {
        addEffect('numberTurnedOff', { presentName, entryCount: countEntriesWith((oneDetail) => hasFormerName(oneDetail) && typeof oneDetail.numericValue === 'number') })
      }
      if (formerFields.text.enabled && !enabledFields.text.enabled) {
        addEffect('textTurnedOff', { presentName, entryCount: countEntriesWith((oneDetail) => hasFormerName(oneDetail) && oneDetail.textValue) })
      }
      const isChanged = JSON.stringify(enabledFields) !== JSON.stringify(formerFields)
      if (isChanged && effects.length === effectCountBefore) addEffect('detailChanged', { presentName, entryCount })
    }
    if (presentName !== formerName && !keptFormerNames.includes(presentName)) {
      addEffect('detailNameInUse', { presentName, entryCount: countEntriesWithName(presentName) })
    }
  }

  const keptIds = editedTopic.children.map((oneDetail) => oneDetail.id)
  for (const { id, name: formerName } of userTopics.filter((oneTopic) => formerTopic.childPropertyIds.includes(oneTopic.id))) {
    if (!keptIds.includes(id)) addEffect('detailRemoved', { formerName, entryCount: countEntriesWithName(formerName) })
  }

  const { eventWithDuration, autoEndMinutes } = editedTopic
  if (eventWithDuration && autoEndMinutes !== formerTopic.autoEndMinutes) {
    const activeEntries = topicEntries.filter((oneEntry) => readTopicEntryTimes(oneEntry, currentTime).isOpen)
    addEffect('endLimitChanged', {
      autoEndMinutes,
      entryCount: activeEntries.length,
      endingCount: activeEntries.filter((oneEntry) => !readTopicEntryTimes({ ...oneEntry, autoEndMinutes }, currentTime).isOpen).length
    })
  }
  return effects
}
