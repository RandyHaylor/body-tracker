// Whether two spans of days ({ startDate, endDate }) overlap or lie close enough
// to be the same bleeding: no more flow-free days between them than policy allows.

import { loadMenstrualCyclePolicyRuleValuesById } from '../policy/loadMenstrualCyclePolicyRuleValuesById.js'
import { countCalendarDaysBetweenDateStrings } from './countCalendarDaysBetweenDateStrings.js'

export function checkWhetherDateSpansTouch(firstSpan, secondSpan) {
  const [earlierSpan, laterSpan] = firstSpan.startDate <= secondSpan.startDate ? [firstSpan, secondSpan] : [secondSpan, firstSpan]
  const maximumGapDays = loadMenstrualCyclePolicyRuleValuesById('menstrual.period.maximumGapDays').days
  return countCalendarDaysBetweenDateStrings(earlierSpan.endDate, laterSpan.startDate) - 1 <= maximumGapDays
}
