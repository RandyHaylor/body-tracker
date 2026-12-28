// The question before a topic with affected data is saved, or null if nothing
// that was logged is affected.
//   topicChangeEffects: from listTopicChangeEffects

import { formatMinuteCount } from './formatMinuteCount.js'

const countEntries = (entryCount) => entryCount + (entryCount === 1 ? ' entry' : ' entries')

const EFFECT_TEXTS = {
  topicRenamed: ({ formerName, presentName, entryCount }) => `${formerName} will be called ${presentName}, also in its ${countEntries(entryCount)}.`,
  topicNameInUse: ({ presentName, entryCount }) => (entryCount === 1
    ? `1 earlier entry is already called ${presentName}. It will belong to this topic.`
    : `${entryCount} earlier entries are already called ${presentName}. They will belong to this topic.`),
  detailRenamed: ({ formerName, presentName, entryCount }) => `${formerName} will be called ${presentName}, also in ${countEntries(entryCount)}.`,
  numberTurnedOff: ({ presentName, entryCount }) => `${presentName} will have no numbers any more. The numbers in ${countEntries(entryCount)} stay.`,
  textTurnedOff: ({ presentName, entryCount }) => `${presentName} will have no text any more. The text in ${countEntries(entryCount)} stays.`,
  detailChanged: ({ presentName, entryCount }) => `${presentName} changes for new entries. ` + (entryCount === 1
    ? 'The 1 entry that has it stays as it is.'
    : `The ${entryCount} entries that have it stay as they are.`),
  detailNameInUse: ({ presentName, entryCount }) => `${entryCount} earlier ` + (entryCount === 1 ? 'entry already has ' : 'entries already have ')
    + presentName + '. It will be the same detail.',
  detailRemoved: ({ formerName, entryCount }) => `${formerName} will be removed from the topic. It stays in the ${countEntries(entryCount)} that `
    + (entryCount === 1 ? 'has it.' : 'have it.'),
  endLimitChanged: ({ autoEndMinutes, entryCount, endingCount }) => {
    const limitText = `${entryCount} active ${entryCount === 1 ? 'entry' : 'entries'} will also end automatically after ${formatMinuteCount(autoEndMinutes).replaceAll(' ', '\u00a0')}.`
    if (endingCount === 0) return limitText
    return limitText + '\n\n' + (endingCount === 1
      ? '1 active entry is already older than that, so it ends.'
      : `${endingCount} active entries are already older than that, so they end.`)
  }
}

export function describeTopicChangeEffects(topicChangeEffects) {
  if (topicChangeEffects.length === 0) return null
  return [
    'These changes affect what you already logged:',
    ...topicChangeEffects.map((oneEffect) => EFFECT_TEXTS[oneEffect.effect](oneEffect)),
    'Save these changes?'
  ].join('\n\n')
}
