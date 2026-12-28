// The rounds of a cycle so far, newest first: one per period start, up to the
// day before the next one. Worked out from listCyclePhases; never stored, and
// symptoms are never tied to a round.
//   { startDate, endDate (null: still going), lengthDays (null: still going),
//     isPredicted: its start, or its end once finished, is a prediction,
//     isInterrupted: followed by a break, so its phases are not known; one still
//                    going: nothing was logged for so long that it is a break,
//     isLeftOut: the user marked the period after it as an outlier,
//     touchesCloseStart?: ignored in averages (see listFinishedCycles) }
//   periods: the cycle's stored periods

import { addCalendarDaysToDateString } from './addCalendarDaysToDateString.js'
import { countCalendarDaysBetweenDateStrings } from './countCalendarDaysBetweenDateStrings.js'

export function listCycleRoundsFromPhases(cyclePhases, periods) {
  const phasesSoFar = cyclePhases.filter((onePhase) => onePhase.cycleStartDate && onePhase.state !== 'future')
  const currentPhase = phasesSoFar.find((onePhase) => onePhase.state === 'current')
  const roundStartDates = [...new Set(phasesSoFar.map((onePhase) => onePhase.cycleStartDate))]
  return roundStartDates.map((startDate, roundIndex) => {
    const isCurrentRound = Boolean(currentPhase) && currentPhase.cycleStartDate === startDate
    const phasesOfRound = phasesSoFar.filter((onePhase) => onePhase.cycleStartDate === startDate)
    const endDate = isCurrentRound ? null : phasesOfRound[phasesOfRound.length - 1].endDate
    const lengthDays = endDate ? countCalendarDaysBetweenDateStrings(startDate, endDate) + 1 : null
    return {
      startDate,
      endDate,
      lengthDays,
      isLeftOut: endDate !== null && (periods || []).some(
        (onePeriod) => onePeriod.isOutlier && onePeriod.startDate === addCalendarDaysToDateString(endDate, 1)
      ),
      isInterrupted: phasesOfRound.some((onePhase) => Boolean(onePhase.isBreak) || (!isCurrentRound && onePhase.type === 'unknown')),
      isPredicted: phasesOfRound.some((onePhase) => onePhase.cycleStartIsPredicted || (!isCurrentRound && onePhase.cycleEndIsPredicted)),
      ...(phasesOfRound.some((onePhase) => onePhase.touchesCloseStart) ? { touchesCloseStart: true } : {})
    }
  }).reverse()
}
