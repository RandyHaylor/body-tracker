// Opens one window about the data on Google Drive and waits for the answer.
//   context: { mountElement, renderFunctions }
//   facts: { questionName, ... }, see describeSyncQuestion.js
//   options:
//     checkWhetherScreenIsOpen()  if the screen was left, no window opens and the
//                                 promise never resolves
//     doAnswer(answered)          does it while the window waits. If it gives a code
//                                 ('wrongPasscode', 'failed') or throws, nothing was
//                                 changed, and the window stays open
// Resolves to the answer: { answer, passcode?, keepsCopy? }.

import { logProblem } from '../logging/logProblem.js'

export function askSyncQuestion({ mountElement, renderFunctions }, facts, { checkWhetherScreenIsOpen, doAnswer = async () => undefined }) {
  return new Promise(function waitForAnswer(resolve) {
    if (!checkWhetherScreenIsOpen()) return
    const removeQuestion = renderFunctions.renderSyncQuestion(mountElement, facts, {
      async onAnswered(answered) {
        let problemCode
        try {
          problemCode = await doAnswer(answered)
        } catch (answerError) {
          logProblem('The answer could not be carried out', answerError)
          problemCode = 'failed'
        }
        if (problemCode) return problemCode
        removeQuestion()
        resolve(answered)
        return undefined
      }
    })
  })
}
