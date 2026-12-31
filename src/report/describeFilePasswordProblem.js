// What is wrong with a new password for a file that will be shared, as a text
// for the user, or null. It may not be the app passcode: sharing the file must
// never give away the key to everything else.
//   checkWhetherIsAccepted(password): whether it meets the rules (see filePasswordRules.js)

import { SHORTEST_FILE_PASSWORD } from './filePasswordRules.js'

export function describeFilePasswordProblem(password, repeatedPassword, { checkWhetherIsAccepted, checkWhetherIsAppPasscode }) {
  if (password.length < SHORTEST_FILE_PASSWORD) return 'The password needs at least ' + SHORTEST_FILE_PASSWORD + ' characters.'
  if (!checkWhetherIsAccepted(password)) return 'This password does not meet the rules below it.'
  if (password !== repeatedPassword) return 'The passwords do not match.'
  if (checkWhetherIsAppPasscode(password)) return 'Choose a password that is not your app passcode. Whoever gets the file must not get into your app.'
  return null
}
