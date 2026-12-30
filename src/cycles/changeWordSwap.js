// The person's own word for one part of a cycle, at most LONGEST_WORD_LENGTH characters.
// Without a word it is the normal one again. Returns the new cycle.wordSwaps.

const LONGEST_WORD_LENGTH = 8

export function changeWordSwap(wordSwaps, wordName, { text, isUsedOnReports }) {
  const { [wordName]: unusedFormerSwap, ...otherSwaps } = wordSwaps || {}
  const shortText = [...String(text || '').trim()].slice(0, LONGEST_WORD_LENGTH).join('').trim()
  return shortText ? { ...otherSwaps, [wordName]: { text: shortText, isUsedOnReports: Boolean(isUsedOnReports) } } : otherSwaps
}
