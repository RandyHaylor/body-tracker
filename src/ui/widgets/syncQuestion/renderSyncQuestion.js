// One question about the data on Google Drive: a passcode it needs, data that is
// different, a file that is missing, a backup to restore. It only asks. What the
// answer means is decided in src/deviceSwitching/.
//
// Signature: renderSyncQuestion(rootElement, applicationState, eventCallbacks)
//   applicationState: { questionName, ...facts }, all of them in describeSyncQuestion.js
//   eventCallbacks:   { onAnswered({ answer, passcode? (for 'open'),
//                                    keepsCopy? (for 'overwrite' of overwriteDriveData) }) }
//     It can return a promise. If that gives 'wrongPasscode' or 'failed', the
//     window says so and stays open for another try.
// Returns a function that removes the question. It never closes by itself.

import { renderQuestionWindow } from '../questionWindow/renderQuestionWindow.js'
import { describeSyncQuestion } from './describeSyncQuestion.js'

export function renderSyncQuestion(rootElement, applicationState, eventCallbacks) {
  const windowState = describeSyncQuestion(applicationState)
  const { field, checkText } = windowState
  const { removeWindow } = renderQuestionWindow(rootElement, windowState, {
    onAnswered(answer, { fieldText, isChecked }) {
      const needsField = field?.answer === answer
      return eventCallbacks.onAnswered({
        answer,
        ...(needsField && field.isMasked ? { passcode: fieldText } : {}),
        ...(needsField && checkText ? { keepsCopy: isChecked } : {})
      })
    }
  })
  return removeWindow
}
