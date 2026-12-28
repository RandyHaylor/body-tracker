// Groups sorted calendar dates into bleedings, [{ startDate, endDate }]: dates that
// are close enough belong to the same one (see checkWhetherDateSpansTouch).

import { checkWhetherDateSpansTouch } from './checkWhetherDateSpansTouch.js'

export function groupDatesIntoBleedings(calendarDates) {
  const bleedings = []
  for (const oneDate of calendarDates) {
    const lastBleeding = bleedings[bleedings.length - 1]
    const oneDaySpan = { startDate: oneDate, endDate: oneDate }
    if (lastBleeding && checkWhetherDateSpansTouch(lastBleeding, oneDaySpan)) lastBleeding.endDate = oneDate
    else bleedings.push(oneDaySpan)
  }
  return bleedings
}
