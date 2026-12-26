// Likely ovulation days for the calendar: [{ startDate, endDate }]. The usual
// luteal length before the next period start, known or predicted, a few days
// either side (see policy). An estimate from dates only, never for birth
// control. None where the next period is not known, where predictions or the
// ovulation estimate are turned off, or where a cycle is too short for the usual luteal length.

import { loadMenstrualCyclePolicyRuleValuesById } from '../policy/loadMenstrualCyclePolicyRuleValuesById.js'
import { addCalendarDaysToDateString } from './addCalendarDaysToDateString.js'

export function listLikelyOvulationDays(cyclePhases, cycle) {
  if (cycle.predictionsAreShown === false || cycle.ovulationEstimateIsShown === false) return []
  const { daysEitherSide } = loadMenstrualCyclePolicyRuleValuesById('menstrual.ovulation.likelyDays')
  return cyclePhases
    // With no follicular phase before it, luteal did not start where it should.
    .filter((onePhase, phaseIndex) => onePhase.type === 'luteal' && phaseIndex > 0 && cyclePhases[phaseIndex - 1].type === 'follicular')
    .map((onePhase) => ({
      startDate: addCalendarDaysToDateString(onePhase.startDate, -daysEitherSide),
      endDate: addCalendarDaysToDateString(onePhase.startDate, daysEitherSide)
    }))
}
