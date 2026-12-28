// From when to when a topic entry and each of its symptoms lasted. Everything
// that needs these times gets them here. Whether an end was given at all is also
// read by listOpenEntriesOfTopic.js.
//   An entry is stored as:
//     timestamp            when it was, or when it started
//     until                only with a time range: its end, or null for none given
//     autoEndMinutes       an entry without an end ends by itself after this time
//     details: [{ detailId, detailName, numericValue?, textValue?, unit?,
//                 timing? 'whole' | 'time' | 'range' (only with a time range),
//                 from?, until? (null: ends when the entry ends) }]
// The auto-end is worked out here and never stored, so it follows the start.
//
// Returns { startedAt, endedAt (null: one moment), isOpen (still going on),
//           endIsAutomatic (it ended by itself; gone once the user gives an end),
//           details: [{ ...detail, startedAt, endedAt (null: one moment) }] }.

import { clampAutoEndMinutes } from './clampAutoEndMinutes.js'
import { fitDetailsIntoEntryTimes } from './fitDetailsIntoEntryTimes.js'

const MILLISECONDS_PER_MINUTE = 60000

export function readTopicEntryTimes(userEntry, currentTime = new Date().toISOString()) {
  const { timestamp: startedAt, until, autoEndMinutes } = userEntry
  const storedDetails = userEntry.details || []
  if (until === undefined) {
    return { startedAt, endedAt: null, isOpen: false, endIsAutomatic: false, details: storedDetails.map((oneDetail) => ({ ...oneDetail, startedAt, endedAt: null })) }
  }

  let endedAt = until
  let isOpen = false
  if (until === null) {
    const startTime = new Date(startedAt).getTime()
    const autoEndTime = startTime + clampAutoEndMinutes(autoEndMinutes) * MILLISECONDS_PER_MINUTE
    const nowTime = new Date(currentTime).getTime()
    isOpen = nowTime < autoEndTime
    endedAt = new Date(Math.max(startTime, Math.min(nowTime, autoEndTime))).toISOString()
  }

  const readDetailSpan = ({ timing, from, until: detailEnd }) => {
    if (timing === 'time') return { startedAt: from, endedAt: null }
    if (timing === 'range') return { startedAt: from, endedAt: detailEnd === null ? endedAt : detailEnd }
    return { startedAt, endedAt }
  }
  return {
    startedAt, endedAt, isOpen, endIsAutomatic: until === null && !isOpen,
    details: fitDetailsIntoEntryTimes(storedDetails, { startedAt, endedAt }).details
      .map((oneDetail) => ({ ...oneDetail, ...readDetailSpan(oneDetail) }))
  }
}
