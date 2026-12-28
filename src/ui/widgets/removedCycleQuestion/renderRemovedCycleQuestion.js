// Asked after a merge, once for the whole cycle: it was removed on one device, and
// something in it was logged or changed on another that had not seen that. Shows
// what is meant. If the data was kept when the cycle was removed, the question is only
// whether it comes back, and nothing is deleted either way.
//
// Signature: renderRemovedCycleQuestion(rootElement, applicationState, eventCallbacks)
//   applicationState: { question } (see listOpenMergeQuestions.js):
//                     { kind: 'cycle', id, records: [{ kind, id, record }], dataWasKept }
//   eventCallbacks:   { onAnswered('keep' | 'delete' | 'decideLater') }, called once
// Returns a function that removes the question.

import { describeRecordInQuestion } from '../deletedRecordQuestion/describeRecordInQuestion.js'
import { renderKeepOrDeleteWindow } from '../deletedRecordQuestion/renderKeepOrDeleteWindow.js'

function describeRecordCount(records) {
  const areSymptoms = records.every((oneRecord) => oneRecord.kind === 'cycleSymptom')
  const nounText = areSymptoms ? ['symptom', 'symptoms'] : ['entry', 'entries']
  return records.length + ' ' + nounText[records.length === 1 ? 0 : 1]
}

function buildWindowTexts({ records, dataWasKept }) {
  const isOne = records.length === 1
  const countText = describeRecordCount(records)
  if (dataWasKept) {
    return {
      titleText: 'Bring your cycle back?',
      explanationText: 'You removed your cycle on one device, but logged ' + countText + ' on another. The data stays either way.',
      harmlessAnswerTexts: { keep: 'Bring it back', delete: 'Leave it removed' }
    }
  }
  return {
    titleText: 'Keep your cycle?',
    explanationText: [
      'You removed it on one device, but logged or changed ' + countText + ' on another.',
      isOne ? 'If you keep it, this one stays.' : 'If you keep it, these ' + records.length + ' stay.',
      'The symptoms you deleted stay deleted.',
      isOne ? 'If you delete it, this one is deleted too.' : 'If you delete it, these ' + records.length + ' are deleted too.'
    ].join(' ')
  }
}

export function renderRemovedCycleQuestion(rootElement, { question }, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument
  const { recordElement, updateScrollHint, removeWindow } = renderKeepOrDeleteWindow(
    rootElement, { ...buildWindowTexts(question), countText: '' }, eventCallbacks
  )

  const listElement = ownerDocument.createElement('ul')
  listElement.className = 'bt-removed-cycle-question-list'
  recordElement.appendChild(listElement)
  const readStart = ({ record }) => new Date(record.when || record.startDate)
  for (const { kind, record } of [...question.records].sort((leftRecord, rightRecord) => readStart(leftRecord) - readStart(rightRecord))) {
    const { nameText, timeText, valueTexts } = describeRecordInQuestion(kind, record)
    const symptomElement = ownerDocument.createElement('li')
    symptomElement.className = 'bt-removed-cycle-question-symptom'
    const lines = [
      ['bt-question-window-record-name', nameText], ['bt-question-window-record-time', timeText],
      ...valueTexts.map((oneText) => ['bt-question-window-record-value', oneText])
    ]
    for (const [className, lineText] of lines) {
      const lineElement = ownerDocument.createElement('p')
      lineElement.className = className
      lineElement.textContent = lineText
      symptomElement.appendChild(lineElement)
    }
    listElement.appendChild(symptomElement)
  }
  updateScrollHint()

  return removeWindow
}
