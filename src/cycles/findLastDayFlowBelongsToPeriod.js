// The last day on which logged flow simply belongs to the period that started on
// startDate, also after days with nothing logged: up to the policy's normal period
// length, or the usual length the user entered if that is longer (user, 2026-12-28).

import { loadMenstrualCyclePolicyRuleValuesById } from '../policy/loadMenstrualCyclePolicyRuleValuesById.js'
import { addCalendarDaysToDateString } from './addCalendarDaysToDateString.js'

export function findLastDayFlowBelongsToPeriod(startDate, usualPeriodLengthDays) {
  const normalLengthDays = loadMenstrualCyclePolicyRuleValuesById('menstrual.period.normalMaximumLengthDays').days
  return addCalendarDaysToDateString(startDate, Math.max(normalLengthDays, usualPeriodLengthDays || 0) - 1)
}
