// Asks on Home what a merge left for the user to decide, one question after the other.
//   "Decide later" asks again after the next unlock or login. How many there are is
// fixed when the first one opens. If an answer can't be saved, its question opens
// again. No further one opens when Home was left or opened anew: over the lock screen,
// it would show health data.
//   context: { mountElement, applicationState, renderFunctions }
//   appActions: { checkWhetherHomeIsOpen(),
//                 saveAnswer(buildPartialUpdate, continueAfterSave, continueAfterFailure) }
//   continueAfterwards({ isAnythingSaved })

import { answerMergeQuestion } from '../merge/answerMergeQuestion.js'
import { listOpenMergeQuestions } from '../merge/listOpenMergeQuestions.js'
import { readTemperatureUnit } from '../temperature/readTemperatureUnit.js'

const writeQuestionKey = (oneQuestion) => oneQuestion.kind + ' ' + oneQuestion.id

export function askOpenMergeQuestions({ mountElement, applicationState, renderFunctions }, appActions, continueAfterwards) {
  applicationState.mergeQuestionsPutOff ??= []
  const listQuestions = () => listOpenMergeQuestions(applicationState.userData || {})
    .filter((oneQuestion) => !applicationState.mergeQuestionsPutOff.includes(writeQuestionKey(oneQuestion)))
  const questionKeys = listQuestions().map(writeQuestionKey)
  let isAnythingSaved = false

  function askQuestion(questionIndex) {
    if (!appActions.checkWhetherHomeIsOpen()) return
    if (questionIndex === questionKeys.length) {
      continueAfterwards({ isAnythingSaved })
      return
    }
    const question = listQuestions().find((oneQuestion) => writeQuestionKey(oneQuestion) === questionKeys[questionIndex])
    if (!question) {
      askQuestion(questionIndex + 1)
      return
    }

    const renderQuestion = question.kind === 'cycle' ? renderFunctions.renderRemovedCycleQuestion : renderFunctions.renderDeletedRecordQuestion
    const removeQuestion = renderQuestion(mountElement, {
      question, questionNumber: questionIndex + 1, questionCount: questionKeys.length,
      temperatureUnit: readTemperatureUnit(applicationState.deviceSpecificSettings)
    }, {
      onAnswered(answer) {
        if (answer === 'decideLater') {
          applicationState.mergeQuestionsPutOff.push(writeQuestionKey(question))
          removeQuestion()
          askQuestion(questionIndex + 1)
          return
        }
        appActions.saveAnswer(
          (latestUserData) => answerMergeQuestion(latestUserData, question, answer, new Date().toISOString()),
          function askNextQuestion() {
            isAnythingSaved = true
            removeQuestion()
            askQuestion(questionIndex + 1)
          },
          function askAgain() {
            removeQuestion()
            askQuestion(questionIndex)
          }
        )
      }
    })
  }
  askQuestion(0)
}
