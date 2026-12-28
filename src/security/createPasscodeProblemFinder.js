// What makes a new passcode one of the first to be guessed. It is refused when it
// IS a common password or a pattern, so one of these covers all of it. With
// anything more in it, it is accepted (user, 2026-12-28).
//
//   passcodeLibrary: zxcvbn-ts, see loadPasscodeProblemFinder.js
// Returns findPasscodeProblem(passcode): 'commonPassword', 'repetition',
// 'sequence', 'keyboardPattern', 'date', or null.

// Where several fit, the first one is named.
const PROBLEM_BY_PATTERN = [
  ['repeat', 'repetition'], ['sequence', 'sequence'], ['date', 'date'], ['dictionary', 'commonPassword'], ['spatial', 'keyboardPattern']
]

export function createPasscodeProblemFinder(passcodeLibrary) {
  const { adjacencyGraphs, dictionary } = passcodeLibrary['language-common']
  const patternFinder = new passcodeLibrary.core.ZxcvbnFactory({
    graphs: adjacencyGraphs, dictionary: { 'passwords-common': dictionary['passwords-common'] }
  })

  return function findPasscodeProblem(passcode) {
    // The library finds "aaaaaaaa" and "abcdefgh" only without a capital.
    const patternsOfAll = [passcode, passcode.toLowerCase()].flatMap((oneText) => patternFinder.getMatches(oneText)
      .filter((oneMatch) => oneMatch.i === 0 && oneMatch.j === oneText.length - 1)
      .map((oneMatch) => oneMatch.pattern))
    const foundProblem = PROBLEM_BY_PATTERN.find(([patternName]) => patternsOfAll.includes(patternName))
    return foundProblem ? foundProblem[1] : null
  }
}
