// Follows the start of an entry that has no end yet: " to --/--, --:--", like the
// empty end in the time entry. With hyphens and a space that no line break splits.

export function describeMissingEnd() {
  return ' to \u2011\u2011/\u2011\u2011,\u00a0\u2011\u2011:\u2011\u2011'
}
