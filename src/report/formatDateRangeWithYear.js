// 'Dec 17–21, 2026'; the same date twice: 'Dec 17, 2026'.

import { formatCalendarDateRange } from '../ui/formatting/formatCalendarDateRange.js'

export function formatDateRangeWithYear(firstDate, lastDate) {
  return formatCalendarDateRange(firstDate, lastDate) + ', ' + lastDate.slice(0, 4)
}
