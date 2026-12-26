// 'Dec 23–29'; 'Dec 29 – Jan 4' across months; 'Dec 3' for a single day.

import { formatShortCalendarDate } from './formatShortCalendarDate.js'

export function formatCalendarDateRange(firstDate, lastDate) {
  if (firstDate === lastDate) return formatShortCalendarDate(firstDate)
  return firstDate.slice(0, 7) === lastDate.slice(0, 7)
    ? formatShortCalendarDate(firstDate) + '–' + Number(lastDate.slice(8))
    : formatShortCalendarDate(firstDate) + ' – ' + formatShortCalendarDate(lastDate)
}
