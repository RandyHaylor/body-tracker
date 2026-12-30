// A calendar on which period days or spotting days are marked: from the calendar's
// buttons, and in the setup. What a tap does: see createDayMarking. It asks before a day
// of the other kind is changed.
//
// Signature: renderDayMarking(parentElement, markingState, { onChanged?() })
//   markingState: { cycle, periods, spottingDates, isSpotting, todayDate, shownMonthFirstDate?,
//                   cycleWords, screenElement: where the question opens }
// Returns { tapDay(calendarDate, continueAfterTap?), readDays(), checkWhetherIsChanged(),
//           checkWhetherIsMarked(calendarDate), cleanupDayMarking() }.

import { listDatesOfPeriods } from '../../../cycles/listDatesOfPeriods.js'
import { renderConfirmationOverlay } from '../../widgets/confirmationOverlay/renderConfirmationOverlay.js'
import { createDayMarking } from './createDayMarking.js'
import { readEarliestEntryMonth } from './readEarliestEntryMonth.js'
import { renderCycleMonth } from './renderCycleMonth.js'

export function renderDayMarking(parentElement, markingState, { onChanged = () => {} } = {}) {
  const { cycle, periods, spottingDates, isSpotting, todayDate, cycleWords, screenElement } = markingState
  const { tapDay: markDay, readMarkedDays, ...dayMarking } = createDayMarking({ periods, spottingDates, isSpotting, listDatesOfPeriods })
  const [dayWord, otherWord] = (isSpotting ? [cycleWords.spotting, cycleWords.period] : [cycleWords.period, cycleWords.spotting]).map((oneWord) => oneWord.toLowerCase())
  let shownMonthFirstDate = markingState.shownMonthFirstDate || todayDate.slice(0, 7) + '-01'
  let removeQuestion = null
  const cardElement = parentElement.ownerDocument.createElement('div')
  cardElement.className = 'bt-cycle-calendar'
  parentElement.appendChild(cardElement)

  function closeQuestion() {
    if (removeQuestion) removeQuestion()
    removeQuestion = null
  }
  function tapDay(calendarDate, continueAfterTap = () => {}) {
    function showChange() {
      rerenderMonth()
      onChanged()
      continueAfterTap()
    }
    const convertDay = markDay(calendarDate)
    if (!convertDay) {
      showChange()
      return
    }
    closeQuestion()
    removeQuestion = renderConfirmationOverlay(screenElement, { message: 'Convert from ' + otherWord + ' to ' + dayWord + ' day?', positive: true }, {
      onConfirmed() {
        closeQuestion()
        convertDay()
        showChange()
      },
      onCancelled: closeQuestion
    })
  }
  function rerenderMonth() {
    cardElement.replaceChildren()
    renderCycleMonth(cardElement, {
      cycle, cyclePhases: [], todayDate, shownMonthFirstDate, earliestMonthFirstDate: readEarliestEntryMonth(todayDate),
      datesWithEntries: new Set(), spottingDates: new Set(), cycleWords, markedDays: readMarkedDays()
    }, {
      onDayTapped: (calendarDate) => tapDay(calendarDate),
      onMonthShown(monthFirstDate) {
        shownMonthFirstDate = monthFirstDate
        rerenderMonth()
      }
    })
  }
  rerenderMonth()
  return { ...dayMarking, tapDay, cleanupDayMarking: closeQuestion }
}
