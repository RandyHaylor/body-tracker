// What makes a new passcode one of the first to be guessed. It is refused when
// there is nothing in it but patterns, or nothing but one common password and
// patterns around it. With anything else in it, even one character, it is
// accepted, and so are two common words together (2026-12-28).
//
//   passcodeLibrary: zxcvbn-ts, see loadPasscodeProblemFinder.js
// Returns findPasscodeProblem(passcode): 'commonPassword', 'repetition',
// 'sequence', 'keyboardPattern', 'date', or null.

// 'regex' finds years. Where several fit all of it, the first one is named.
const PROBLEM_BY_KIND = {
  repeat: 'repetition', sequence: 'sequence', date: 'date', regex: 'date', dictionary: 'commonPassword', spatial: 'keyboardPattern'
}
const KINDS = Object.keys(PROBLEM_BY_KIND)

export function createPasscodeProblemFinder(passcodeLibrary) {
  const { adjacencyGraphs, dictionary } = passcodeLibrary['language-common']
  const patternFinder = new passcodeLibrary.core.ZxcvbnFactory({
    graphs: adjacencyGraphs, dictionary: { 'passwords-common': dictionary['passwords-common'] }
  })

  // Also in small letters: the library finds "aaaaaaaa" and "abcdefgh" only
  // without a capital.
  const findParts = (passcode) => [passcode, passcode.toLowerCase()]
    .flatMap((oneText) => patternFinder.getMatches(oneText))
    .filter((oneMatch) => KINDS.includes(oneMatch.pattern))
    .map((oneMatch) => ({ start: oneMatch.i, end: oneMatch.j + 1, kind: oneMatch.pattern }))

  // Several parts in a row, without a gap. Goes from left to right and remembers,
  // for each place in the passcode, how everything before it can be made up:
  //   longestPattern: of patterns only (null: not possible)
  //   hasPassword:    of one common password and patterns
  function findProblemOfSeveralParts(passcode, parts) {
    const waysByPlace = Array.from({ length: passcode.length + 1 }, () => ({ longestPattern: null, hasPassword: false }))
    waysByPlace[0].longestPattern = { length: 0 }
    for (const { start, end, kind } of [...parts].sort((leftPart, rightPart) => leftPart.end - rightPart.end)) {
      const before = waysByPlace[start]
      const after = waysByPlace[end]
      if (kind === 'dictionary') {
        if (before.longestPattern) after.hasPassword = true
        continue
      }
      if (before.hasPassword) after.hasPassword = true
      if (!before.longestPattern) continue
      const thisPattern = { length: end - start, kind }
      const longerPattern = thisPattern.length > before.longestPattern.length ? thisPattern : before.longestPattern
      if (!after.longestPattern || longerPattern.length > after.longestPattern.length) after.longestPattern = longerPattern
    }
    const { longestPattern, hasPassword } = waysByPlace[passcode.length]
    if (hasPassword) return PROBLEM_BY_KIND.dictionary
    return longestPattern ? PROBLEM_BY_KIND[longestPattern.kind] : null
  }

  return function findPasscodeProblem(passcode) {
    if (!passcode) return null
    const parts = findParts(passcode)
    const kindsOfAll = parts.filter((onePart) => onePart.start === 0 && onePart.end === passcode.length).map((onePart) => onePart.kind)
    const firstKind = KINDS.find((oneKind) => kindsOfAll.includes(oneKind))
    return firstKind ? PROBLEM_BY_KIND[firstKind] : findProblemOfSeveralParts(passcode, parts)
  }
}
