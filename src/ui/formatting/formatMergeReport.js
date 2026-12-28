// What a merge did, as text for the user: "3 entries added, 2 changed, 1 deleted." and
// "1 topic added: Sleep". What did not happen is left out.
//   mergeReport: from buildMergeReport.js

const NOTHING_NEW_TEXT = 'Nothing new: everything was here already.'

export function formatMergeReport({ entriesAdded, entriesChanged, entriesDeleted, addedTopics }) {
  const countTexts = [[entriesAdded, 'added'], [entriesChanged, 'changed'], [entriesDeleted, 'deleted']]
    .filter(([entryCount]) => entryCount > 0)
    .map(([entryCount, actionText], textIndex) => entryCount + (textIndex > 0 ? ' ' : entryCount === 1 ? ' entry ' : ' entries ') + actionText)
  const lines = [
    ...(countTexts.length > 0 ? [countTexts.join(', ') + '.'] : []),
    ...(addedTopics.length > 0 ? [addedTopics.length + (addedTopics.length === 1 ? ' topic' : ' topics') + ' added: ' + addedTopics.join(', ')] : [])
  ]
  return lines.length > 0 ? lines.join('\n') : NOTHING_NEW_TEXT
}
