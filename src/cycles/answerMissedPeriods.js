// What the user said about the estimated periods in a gap (user, 2026-12-27).
//   answers: [{ estimatedStartDate, answer, startDate? }]
//     'keep'  it stays an estimate
//     'date'  a period the user entered, from startDate on; it ends "Not having
//             periods" on that day
//     'none'  "I did not have a period": the estimate goes, and until the next
//             period it is a break, so no cycle is reported for that time
// Returns { periods, breaks, cycleEntries }.

import { adjustPeriodsToLoggedFlow } from './adjustPeriodsToLoggedFlow.js'
import { endNotHavingPeriodsOnDate } from './endNotHavingPeriodsOnDate.js'
import { listFlowDatesFromCycleEntries } from './listFlowDatesFromCycleEntries.js'
import { markFlowAsNotPartOfPeriod } from './markFlowAsNotPartOfPeriod.js'

export function answerMissedPeriods(cycle, answers, cycleEntries) {
  const findAnswer = (onePeriod) => (onePeriod.isPredicted && answers.find((oneAnswer) => oneAnswer.estimatedStartDate === onePeriod.startDate)) || {}
  const enteredDates = answers.filter((oneAnswer) => oneAnswer.answer === 'date').map((oneAnswer) => oneAnswer.startDate)
  const changedEntries = enteredDates.reduce(
    (entries, startDate) => endNotHavingPeriodsOnDate(
      markFlowAsNotPartOfPeriod(entries, cycle.id, { startDate, endDate: startDate }, false), cycle.id, startDate
    ), cycleEntries
  )
  const periods = adjustPeriodsToLoggedFlow(
    cycle.periods.filter((onePeriod) => findAnswer(onePeriod).answer !== 'none').map((onePeriod) => {
      const { answer, startDate } = findAnswer(onePeriod)
      return answer === 'date' ? { startDate, endDate: startDate, startIsSetByUser: true, endIsSetByUser: false } : onePeriod
    }),
    listFlowDatesFromCycleEntries(changedEntries, cycle.id),
    (cycle.setupAnswers || {}).usualPeriodLengthDays
  )

  const breaks = [...(cycle.breaks || [])]
  for (const { estimatedStartDate, answer } of answers) {
    if (answer !== 'none') continue
    const nextPeriod = periods.find((onePeriod) => onePeriod.startDate > estimatedStartDate)
    // Several in a row are one break.
    const isInBreak = breaks.some((oneBreak) => oneBreak.startDate <= estimatedStartDate && oneBreak.endDate > estimatedStartDate)
    if (nextPeriod && !isInBreak) breaks.push({ startDate: estimatedStartDate, endDate: nextPeriod.startDate })
  }
  return { periods, breaks, cycleEntries: changedEntries }
}
