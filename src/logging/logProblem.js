// Writes one line to the log: something that went wrong. See README.md in this
// folder. stepText and facts: as for logStep.js.
//   thrownError: what was thrown. Only its kind and its place in the code are
//                written, never its text: that may contain the user's data.

import { appendApplicationLogEntry } from './applicationLogEntryStoreState.js'
import { describeErrorForLog } from './describeErrorForLog.js'
import { describeFactsForLog } from './describeFactsForLog.js'

export function logProblem(stepText, thrownError, facts = {}) {
  const message = stepText + ': ' + describeErrorForLog(thrownError) + describeFactsForLog(facts)
  appendApplicationLogEntry('error', message)
  console.error('[log] ' + message)
}
