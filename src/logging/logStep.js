// Writes one line to the log: something the app did. See README.md in this folder.
//   stepText: a fixed text, written out in the code
//   facts:    { 'files': 3, 'newer': true, 'result': 'sync_off' }; see
//             describeFactsForLog.js for what may be in it

import { appendApplicationLogEntry } from './applicationLogEntryStoreState.js'
import { describeFactsForLog } from './describeFactsForLog.js'

export function logStep(stepText, facts = {}) {
  const message = stepText + describeFactsForLog(facts)
  appendApplicationLogEntry('log', message)
  console.log('[log] ' + message)
}
