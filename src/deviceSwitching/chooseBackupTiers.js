// Which days keep their backup and what it is called, by the user's schedule: the last 3
// days with a copy ('daily'), one a week for the last 4 weeks with a copy ('weekly'), one
// every 4 weeks for the last 6 of those times with a copy ('4weekly'), and one every 24 weeks forever ('24weekly'). The first copy of each
// block stays. A copy that fits several is called by the shortest: it is 'daily' first,
// and moves on as it gets older.
//
// The blocks fit into each other, so a copy that a later rule needs is always
// kept by the earlier ones too. Only copies are counted, never the time since
// then: neither a wrong clock nor a break of months costs anyone a backup.
//
// calendarDates: valid 'YYYY-MM-DD' dates in any order. Returns a Map from each date that
// is kept to its tier.

import { countCalendarDaysBetweenDateStrings } from '../cycles/countCalendarDaysBetweenDateStrings.js'

// A Monday. If it changed, other copies would be the first of their block, and
// the ones kept until then would be removed.
const FIRST_DAY_OF_ALL_BLOCKS = '2024-01-01'
const DAYS_WITH_COPY = 3
const SCHEDULE_BLOCKS = [
  { tier: 'weekly', daysInBlock: 7, blocksToKeep: 4 },
  { tier: '4weekly', daysInBlock: 28, blocksToKeep: 6 },
  { tier: '24weekly', daysInBlock: 168, blocksToKeep: Infinity }
]

export function chooseBackupTiers(calendarDates) {
  const sortedDates = [...new Set(calendarDates)].sort()
  const tiersByDate = new Map(sortedDates.slice(-DAYS_WITH_COPY).map((calendarDate) => [calendarDate, 'daily']))
  for (const { tier, daysInBlock, blocksToKeep } of SCHEDULE_BLOCKS) {
    const findBlock = (calendarDate) =>
      Math.floor(countCalendarDaysBetweenDateStrings(FIRST_DAY_OF_ALL_BLOCKS, calendarDate) / daysInBlock)
    const firstDateOfBlock = new Map()
    for (const calendarDate of sortedDates) {
      const blockNumber = findBlock(calendarDate)
      if (!firstDateOfBlock.has(blockNumber)) firstDateOfBlock.set(blockNumber, calendarDate)
    }
    // From the oldest to the newest, like the dates.
    for (const calendarDate of [...firstDateOfBlock.values()].slice(-blocksToKeep)) {
      if (!tiersByDate.has(calendarDate)) tiersByDate.set(calendarDate, tier)
    }
  }
  return tiersByDate
}
