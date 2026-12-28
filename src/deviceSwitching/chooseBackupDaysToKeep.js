// Which days keep their backup, by the user's schedule: the last 3 days with a
// copy, one a week for 4 weeks, one every 4 weeks for about a year, and one
// every 24 weeks forever. The first copy of each block stays.
//
// The blocks fit into each other, so a copy that a later rule needs is always
// kept by the earlier ones too. Days are counted from the newest copy, never
// from the device's clock: a wrong clock must not cost anyone a backup.
//
// calendarDates: valid 'YYYY-MM-DD' dates in any order. Returns a Set of dates.

import { countCalendarDaysBetweenDateStrings } from '../cycles/countCalendarDaysBetweenDateStrings.js'

// A Monday. If it changed, other copies would be the first of their block, and
// the ones kept until then would be removed.
const FIRST_DAY_OF_ALL_BLOCKS = '2024-01-01'
const DAYS_WITH_COPY = 3
const SCHEDULE_BLOCKS = [
  { daysInBlock: 7, blocksToKeep: 4 },
  { daysInBlock: 28, blocksToKeep: 13 },
  { daysInBlock: 168, blocksToKeep: Infinity }
]

export function chooseBackupDaysToKeep(calendarDates) {
  const sortedDates = [...new Set(calendarDates)].sort()
  const datesToKeep = new Set(sortedDates.slice(-DAYS_WITH_COPY))
  for (const { daysInBlock, blocksToKeep } of SCHEDULE_BLOCKS) {
    const findBlock = (calendarDate) =>
      Math.floor(countCalendarDaysBetweenDateStrings(FIRST_DAY_OF_ALL_BLOCKS, calendarDate) / daysInBlock)
    const firstDateOfBlock = new Map()
    for (const calendarDate of sortedDates) {
      const blockNumber = findBlock(calendarDate)
      if (!firstDateOfBlock.has(blockNumber)) firstDateOfBlock.set(blockNumber, calendarDate)
    }
    const newestBlock = Math.max(...firstDateOfBlock.keys())
    for (const [blockNumber, calendarDate] of firstDateOfBlock) {
      if (blockNumber > newestBlock - blocksToKeep) datesToKeep.add(calendarDate)
    }
  }
  return datesToKeep
}
