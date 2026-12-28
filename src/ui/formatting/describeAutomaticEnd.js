// Marks an entry that ended by itself, because nobody gave it an end in time.
// The number and its unit stay on one line.

import { clampAutoEndMinutes } from '../../topics/clampAutoEndMinutes.js'
import { formatMinuteCount } from './formatMinuteCount.js'

export function describeAutomaticEnd(autoEndMinutes) {
  return 'Ended automatically after ' + formatMinuteCount(clampAutoEndMinutes(autoEndMinutes)).replaceAll(' ', '\u00a0')
}
