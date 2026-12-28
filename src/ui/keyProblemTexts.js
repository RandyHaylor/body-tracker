// What to say when the browser could not calculate the key for a passcode. It is not
// known then whether the passcode is right.

const WHAT_HELPS_TEXT = 'Close other apps and tabs, then try again.'

export const KEY_PROBLEM_TEXTS = {
  login: 'Your passcode could not be checked, because this device could not do the calculation for it. This was not counted as a wrong passcode. ' + WHAT_HELPS_TEXT,
  file: 'The passcode could not be checked, because this device could not do the calculation for it. Nothing was changed. ' + WHAT_HELPS_TEXT
}
