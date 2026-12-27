// Keeps the times of an entry's symptoms inside the entry's own times. Never
// takes a symptom out (user, 2026-12-27): a range is cut to fit, and a specific
// time, or a range that is completely outside, moves to the nearest edge. An end
// that is not set yet (null) stays that way.
//   entryTimes: { startedAt, endedAt }
// Returns { details, changes: [{ formerDetail, fittedDetail }] }.

const readMilliseconds = (isoTimestamp) => new Date(isoTimestamp).getTime()

function fitOneDetail(oneDetail, { startedAt, endedAt }) {
  if (oneDetail.timing !== 'time' && oneDetail.timing !== 'range') return oneDetail
  const isBeforeStart = (isoTimestamp) => readMilliseconds(isoTimestamp) < readMilliseconds(startedAt)
  const isAfterEnd = (isoTimestamp) => readMilliseconds(isoTimestamp) > readMilliseconds(endedAt)
  const moveInside = (isoTimestamp) => {
    if (isBeforeStart(isoTimestamp)) return startedAt
    return isAfterEnd(isoTimestamp) ? endedAt : isoTimestamp
  }
  const fittedStart = moveInside(oneDetail.from)
  if (oneDetail.timing === 'time') return fittedStart === oneDetail.from ? oneDetail : { ...oneDetail, from: fittedStart }

  const fittedEnd = oneDetail.until === null ? null : moveInside(oneDetail.until)
  if (fittedStart === oneDetail.from && fittedEnd === oneDetail.until) return oneDetail
  const nothingIsLeft = fittedEnd === null
    ? isAfterEnd(oneDetail.from)
    : readMilliseconds(fittedStart) >= readMilliseconds(fittedEnd)
  if (!nothingIsLeft) return { ...oneDetail, from: fittedStart, until: fittedEnd }
  const { until: formerEnd, ...otherFields } = oneDetail
  return { ...otherFields, timing: 'time', from: fittedStart }
}

export function fitDetailsIntoEntryTimes(details, entryTimes) {
  const fittedDetails = details.map((oneDetail) => fitOneDetail(oneDetail, entryTimes))
  return {
    details: fittedDetails,
    changes: details
      .map((formerDetail, detailIndex) => ({ formerDetail, fittedDetail: fittedDetails[detailIndex] }))
      .filter(({ formerDetail, fittedDetail }) => formerDetail !== fittedDetail)
  }
}
