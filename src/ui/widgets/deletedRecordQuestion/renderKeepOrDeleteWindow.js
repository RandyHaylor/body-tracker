// The window of both merge questions: Keep, Delete or Decide later. How it is kept
// from being answered by accident: renderQuestionWindow.js.
//
// Signature: renderKeepOrDeleteWindow(rootElement, windowState, eventCallbacks)
//   windowState:    { titleText, explanationText, countText (like '1 of 3', or empty),
//                     harmlessAnswerTexts?: { keep, delete }, if nothing is deleted
//                     by any answer }
//   eventCallbacks: { onAnswered('keep' | 'delete' | 'decideLater') }
// Returns { recordElement (for what the question is about), updateScrollHint() (to
// call once that is filled), removeWindow() }.

import { renderQuestionWindow } from '../questionWindow/renderQuestionWindow.js'

export function renderKeepOrDeleteWindow(rootElement, { titleText, explanationText, countText, harmlessAnswerTexts }, eventCallbacks) {
  return renderQuestionWindow(rootElement, {
    titleText,
    explanationText,
    countText,
    buttons: [
      { answer: 'keep', text: harmlessAnswerTexts?.keep || 'Keep', look: 'main' },
      { answer: 'delete', text: harmlessAnswerTexts?.delete || 'Delete', look: harmlessAnswerTexts ? 'main' : 'danger' },
      { answer: 'decideLater', text: 'Decide later', look: 'quiet', isWide: true }
    ]
  }, { onAnswered(answer) { eventCallbacks.onAnswered(answer) } })
}
