// Asked after a merge, one record at a time: it was deleted on one device, and
// changed on another that had not seen the deletion. Shows the changed version,
// the one that Keep keeps.
//
// Signature: renderDeletedRecordQuestion(rootElement, applicationState, eventCallbacks)
//   applicationState: { question: { kind, id, record } (see describeRecordInQuestion),
//                       questionNumber, questionCount, temperatureUnit: 'F' | 'C' }
//   eventCallbacks:   { onAnswered('keep' | 'delete' | 'decideLater') }, called once
// Returns a function that removes the question.

import { describeRecordInQuestion } from './describeRecordInQuestion.js'
import { renderKeepOrDeleteWindow } from './renderKeepOrDeleteWindow.js'

const ENTRY_TITLE_TEXT = 'Keep this entry?'
const TITLE_TEXT_BY_KIND = { topic: 'Keep this topic?', period: 'Keep this period?' }
const EXPLANATION_TEXT = 'You deleted it on one device, but changed it on another.'
const MORE_EXPLANATION_BY_KIND = { topic: ' Its entries stay either way.' }

export function renderDeletedRecordQuestion(rootElement, applicationState, eventCallbacks) {
  const { question, questionNumber, questionCount, temperatureUnit } = applicationState
  const { nameText, timeText, valueTexts } = describeRecordInQuestion(question.kind, question.record, temperatureUnit)

  const { recordElement, updateScrollHint, removeWindow } = renderKeepOrDeleteWindow(rootElement, {
    titleText: TITLE_TEXT_BY_KIND[question.kind] || ENTRY_TITLE_TEXT,
    explanationText: EXPLANATION_TEXT + (MORE_EXPLANATION_BY_KIND[question.kind] || ''),
    countText: questionCount > 1 ? questionNumber + ' of ' + questionCount : ''
  }, eventCallbacks)

  function appendLine(className, lineText) {
    if (!lineText) return
    const lineElement = rootElement.ownerDocument.createElement('p')
    lineElement.className = className
    lineElement.textContent = lineText
    recordElement.appendChild(lineElement)
  }
  appendLine('bt-question-window-record-name', nameText)
  appendLine(nameText ? 'bt-question-window-record-time' : 'bt-question-window-record-name', timeText)
  for (const oneText of valueTexts) appendLine('bt-question-window-record-value', oneText)
  updateScrollHint()

  return removeWindow
}
