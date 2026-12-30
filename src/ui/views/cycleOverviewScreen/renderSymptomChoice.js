// Behind "•••": every symptom that has no button of its own, then the person's topics.
// A topic is logged as always, as an entry of its own and never in the cycle.
//
// Signature: renderSymptomChoice(parentElement, { topics: [{ topicId, topicName }], cycleWords },
//   { onSymptomPicked(itemName), onTopicPicked(topicId), onNotHavingPeriodsPicked() })

import CYCLE_ITEM_DEFINITIONS from '../../../policy/cycleItems.json' with { type: 'json' }
import { readSymptomLabel } from './readSymptomLabel.js'

const ITEMS_WITH_OWN_BUTTON = ['flow', 'spotting', 'menstrualCramp']

export function renderSymptomChoice(parentElement, { topics, cycleWords }, eventCallbacks) {
  const ownerDocument = parentElement.ownerDocument
  function appendElement(containerElement, tagName, className, textContent) {
    const createdElement = ownerDocument.createElement(tagName)
    createdElement.className = className
    if (textContent !== undefined) createdElement.textContent = textContent
    if (tagName === 'button') createdElement.type = 'button'
    containerElement.appendChild(createdElement)
    return createdElement
  }
  const panelElement = appendElement(parentElement, 'section', 'bt-cycle-entry-panel')
  appendElement(panelElement, 'h3', 'bt-cycle-entry-panel-title', 'What do you want to log?')
  function appendChoices(choices) {
    const choicesElement = appendElement(panelElement, 'div', 'bt-cycle-entry-choices')
    for (const [choiceLabel, handlePick] of choices) {
      appendElement(choicesElement, 'button', 'bt-cycle-entry-choice-button', choiceLabel).addEventListener('click', handlePick)
    }
  }
  appendChoices(Object.keys(CYCLE_ITEM_DEFINITIONS)
    .filter((itemName) => !ITEMS_WITH_OWN_BUTTON.includes(itemName))
    .map((itemName) => [readSymptomLabel(itemName, cycleWords), () => eventCallbacks.onSymptomPicked(itemName)])
    .concat([[cycleWords.notHavingPeriods, () => eventCallbacks.onNotHavingPeriodsPicked()]]))
  if (topics.length === 0) return
  appendElement(panelElement, 'h4', 'bt-cycle-entry-panel-heading', 'Your topics')
  appendChoices(topics.map(({ topicId, topicName }) => [topicName, () => eventCallbacks.onTopicPicked(topicId)]))
}
