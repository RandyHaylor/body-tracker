// What to say when something the person asked for did not work.
//   problemName: 'wrongPasscode' | 'otherVersion' | 'notADataFile' | 'failed'

import { DATA_FILE_PROBLEM_TEXTS } from '../../dataFileProblemTexts.js'

const WRONG_PASSCODE_TEXT = 'Incorrect passcode. Please try again.'
const FAILED_TEXT = 'That did not work. Nothing was changed. Please try again.'

export function describeTaskProblem(problemName) {
  if (problemName === 'wrongPasscode') return WRONG_PASSCODE_TEXT
  return DATA_FILE_PROBLEM_TEXTS[problemName] || FAILED_TEXT
}
