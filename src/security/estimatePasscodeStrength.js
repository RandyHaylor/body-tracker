// How hard a passcode is to guess: 'weak', 'fair', 'good' or 'strong'. An
// estimate of our own, to help choose, not a measurement. It adds up points
// (about one per doubling of the guesses needed), left to right:
//   - what guessers try first counts for little: common words, rows of keys,
//     repeats and years
//   - in a word, each letter after the first is easier to guess
//   - single characters count for how many of their kind there are

import COMMON_PARTS from './commonPasscodeParts.json' with { type: 'json' }

const POINTS = {
  commonWord: 10, keyRow: 8, repeat: 4, year: 7, space: 1, digit: 3.3, symbol: 5.5,
  letter: 4.7, nextLetterOfWord: 2, letterInMixedCase: 5.7
}
const FEWEST_POINTS = [['strong', 54], ['good', 38], ['fair', 28]]
const SHORTEST_KEY_ROW = 3

const reverseText = (text) => [...text].reverse().join('')
const COMMON_WORDS = COMMON_PARTS.words.flatMap((oneWord) => [oneWord, reverseText(oneWord)])
  .sort((leftWord, rightWord) => rightWord.length - leftWord.length)
const KEY_ROWS = COMMON_PARTS.keyRows.flatMap((oneRow) => [oneRow, reverseText(oneRow)])

function findKeyRowLength(restInSmallLetters) {
  let longestLength = 0
  for (let length = SHORTEST_KEY_ROW; length <= restInSmallLetters.length; length++) {
    if (!KEY_ROWS.some((oneRow) => oneRow.includes(restInSmallLetters.slice(0, length)))) break
    longestLength = length
  }
  return longestLength
}

function countLetterPoints(letters) {
  const hasBothCases = letters !== letters.toLowerCase() && letters !== letters.toUpperCase()
  const isCapitalizedWord = letters.length > 3 && letters.slice(1) === letters.slice(1).toLowerCase()
  if (hasBothCases && !isCapitalizedWord) return letters.length * POINTS.letterInMixedCase
  return POINTS.letter + (letters.length - 1) * POINTS.nextLetterOfWord
}

// The next part of the passcode: { length, points }.
function readNextPart(passcode, position) {
  const rest = passcode.slice(position)
  const restInSmallLetters = rest.toLowerCase()
  const restAsLetters = [...restInSmallLetters].map((oneCharacter) => COMMON_PARTS.lookalikes[oneCharacter] || oneCharacter).join('')
  const commonWord = COMMON_WORDS.find((oneWord) => restInSmallLetters.startsWith(oneWord) || restAsLetters.startsWith(oneWord))
  if (commonWord) return { length: commonWord.length, points: POINTS.commonWord }

  // The same one or more characters again, right after each other.
  const repeatMatch = /^(.+?)\1+/.exec(rest)
  if (repeatMatch && repeatMatch[0].length > 2) {
    return { length: repeatMatch[0].length, points: countPoints(repeatMatch[1]) + POINTS.repeat }
  }
  const yearMatch = /^(19|20)\d\d/.exec(rest)
  if (yearMatch) return { length: 4, points: POINTS.year }
  const keyRowLength = findKeyRowLength(restInSmallLetters)
  if (keyRowLength > 0) return { length: keyRowLength, points: POINTS.keyRow }

  const letters = /^[a-z]+/i.exec(rest)
  if (letters) {
    // Up to where a common word starts.
    const nextWordAt = [...letters[0]].findIndex((unusedLetter, letterIndex) => letterIndex > 0
      && COMMON_WORDS.some((oneWord) => restInSmallLetters.startsWith(oneWord, letterIndex)))
    const partLength = nextWordAt === -1 ? letters[0].length : nextWordAt
    return { length: partLength, points: countLetterPoints(letters[0].slice(0, partLength)) }
  }
  if (rest[0] === ' ') return { length: 1, points: POINTS.space }
  return { length: 1, points: /\d/.test(rest[0]) ? POINTS.digit : POINTS.symbol }
}

function countPoints(passcode) {
  let points = 0
  let position = 0
  while (position < passcode.length) {
    const nextPart = readNextPart(passcode, position)
    points += nextPart.points
    position += nextPart.length
  }
  return points
}

export function estimatePasscodeStrength(passcode) {
  const points = countPoints(passcode)
  const reachedStrength = FEWEST_POINTS.find(([, fewestPoints]) => points >= fewestPoints)
  return reachedStrength ? reachedStrength[0] : 'weak'
}
