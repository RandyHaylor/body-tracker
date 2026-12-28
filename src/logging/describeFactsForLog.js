// Facts of a line in the log, such as ' (files: 3, newer: yes)'. Only numbers, yes
// or no, and the words in logWords.json get in. Any other value becomes
// '(left out)': it could be something the user typed.

import LOG_WORDS from './logWords.json' with { type: 'json' }

function describeValue(value) {
  if (typeof value === 'boolean') return value ? 'yes' : 'no'
  if (typeof value === 'number' && Number.isFinite(value)) return String(value)
  if (typeof value === 'string' && Object.hasOwn(LOG_WORDS.words, value)) return LOG_WORDS.words[value]
  return '(left out)'
}

export function describeFactsForLog(facts) {
  const describedFacts = Object.entries(facts).map(([factName, value]) => factName + ': ' + describeValue(value))
  return describedFacts.length === 0 ? '' : ' (' + describedFacts.join(', ') + ')'
}
