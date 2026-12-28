// What to do about an estimated period on the calendar: enter the real date, or
// "Not having periods". Nothing changes until one is chosen.
//
// Signature: openEstimatedPeriodPopOver(rootElement, estimatedPeriod, eventCallbacks)
//   estimatedPeriod: { startDate, minimumDate, maximumDate }: the days the real one can have begun
//   eventCallbacks:  { onDateChosen(calendarDate), onNotHavingPeriodsRequested() }

import notHavingPeriods from '../../../policy/notHavingPeriods.json' with { type: 'json' }
import { formatShortCalendarDate } from '../../formatting/formatShortCalendarDate.js'
import { renderCalendarDayPicker } from '../calendarDayPicker/renderCalendarDayPicker.js'
import { renderSetValuePopOver } from '../setValuePopOver/renderSetValuePopOver.js'

export function openEstimatedPeriodPopOver(rootElement, { startDate, minimumDate, maximumDate }, eventCallbacks) {
  const { bodyElement, closePopOver } = renderSetValuePopOver(rootElement, {
    titleText: 'Estimated period, ' + formatShortCalendarDate(startDate), hasOkButton: false
  }, { onClosed() {} })
  bodyElement.className = 'bt-estimated-period-pop-over-choices'

  function appendChoice(choiceText, handleChoice) {
    const choiceButton = rootElement.ownerDocument.createElement('button')
    choiceButton.type = 'button'
    choiceButton.className = 'bt-cycle-setup-choice-button'
    choiceButton.textContent = choiceText
    choiceButton.addEventListener('click', function choose() {
      closePopOver()
      handleChoice()
    })
    bodyElement.appendChild(choiceButton)
  }

  function pickRealDate() {
    const datePopOver = renderSetValuePopOver(rootElement, { titleText: 'First day of this period', hasOkButton: false }, { onClosed() {} })
    renderCalendarDayPicker(datePopOver.bodyElement, {
      selectedDate: null, firstShownDate: startDate < maximumDate ? startDate : maximumDate, minimumDate, maximumDate
    }, {
      onDaySelected(calendarDate) {
        datePopOver.closePopOver()
        eventCallbacks.onDateChosen(calendarDate)
      }
    })
  }

  if (minimumDate <= maximumDate) appendChoice('Enter the real date', pickRealDate)
  appendChoice(notHavingPeriods.label, () => eventCallbacks.onNotHavingPeriodsRequested())
}
