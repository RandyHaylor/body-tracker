// What is wrong with a new password for a file that will be shared, as a text
// for the user, or null. It may not be the app passcode: sharing the file must
// never give away the key to everything else.

const SHORTEST_PASSWORD = 8

export function describeFilePasswordProblem(password, repeatedPassword, checkWhetherIsAppPasscode) {
  if (password.length < SHORTEST_PASSWORD) return 'The password needs at least ' + SHORTEST_PASSWORD + ' characters.'
  if (password !== repeatedPassword) return 'The passwords do not match.'
  if (checkWhetherIsAppPasscode(password)) return 'Choose a password that is not your app passcode. Whoever gets the file must not get into your app.'
  return null
}
