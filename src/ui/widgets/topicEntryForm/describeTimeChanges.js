// The question asked before the times of symptoms change with those of their
// entry. It names what will change.
//   changes: see fitDetailsIntoEntryTimes

import { convertIsoTimestampToLocalCalendarDateString } from '../../../cycles/convertIsoTimestampToLocalCalendarDateString.js'
import { formatClockTime } from '../../formatting/formatClockTime.js'
import { formatDateAndTime } from '../../formatting/formatDateAndTime.js'

function nameDetail({ detailName, numericValue }) {
  return detailName + (typeof numericValue === 'number' && !Number.isNaN(numericValue) ? ' ' + numericValue : '')
}

function describeOneChange({ formerDetail, fittedDetail }) {
  const involvedDates = [formerDetail.from, formerDetail.until, fittedDetail.from, fittedDetail.until].filter(Boolean).map(convertIsoTimestampToLocalCalendarDateString)
  const formatTime = new Set(involvedDates).size > 1 ? formatDateAndTime : formatClockTime
  const describeTimes = ({ timing, from, until }) => formatTime(from) + (timing === 'range' ? ' – ' + (until ? formatTime(until) : '?') : '')
  const verbText = formerDetail.timing === 'time' ? ' moves from ' : ' changes from '
  return nameDetail(formerDetail) + verbText + describeTimes(formerDetail) + ' to ' + describeTimes(fittedDetail) + '.'
}

export function describeTimeChanges(changes) {
  return changes.map(describeOneChange).concat(['Are you sure?']).join(' ')
}
