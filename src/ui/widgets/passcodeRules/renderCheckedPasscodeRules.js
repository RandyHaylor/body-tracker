// The rules for a new passcode, or the password of a file, together with the check
// behind them, for every screen where one is chosen.
//
// Signature: renderCheckedPasscodeRules(parentElement, { onCheckLoaded, shortestLength?, secretName? })
//   onCheckLoaded(): the answer for a passcode can be another one from now on
// Returns { rootElement, showPasscode(passcode), checkWhetherIsAccepted(passcode),
//           stop(): call it when the screen closes }.

import { loadPasscodeProblemFinder } from '../../../security/loadPasscodeProblemFinder.js'
import { logProblem } from '../../../logging/logProblem.js'
import { renderPasscodeRules } from './renderPasscodeRules.js'

const MINIMUM_PASSCODE_LENGTH = 8

export function renderCheckedPasscodeRules(parentElement, { onCheckLoaded, shortestLength = MINIMUM_PASSCODE_LENGTH, secretName = 'passcode' }) {
  const { rootElement, showResult } = renderPasscodeRules(parentElement, { shortestLength, secretName })
  // Set once the check is loaded. Without it no passcode is accepted.
  let findPasscodeProblem = null
  let isCheckUnavailable = false
  let isStopped = false

  function judgePasscode(passcodeText) {
    const isLongEnough = passcodeText.length >= shortestLength
    if (isCheckUnavailable) return { isLongEnough, commonnessState: 'unavailable' }
    if (!isLongEnough || !findPasscodeProblem) return { isLongEnough, commonnessState: 'open' }
    const problemName = findPasscodeProblem(passcodeText)
    return { isLongEnough, commonnessState: problemName ? 'refused' : 'met', problemName }
  }

  loadPasscodeProblemFinder().then(
    function useLoadedCheck(loadedFinder) { findPasscodeProblem = loadedFinder },
    function reportMissingCheck(loadError) {
      logProblem('The passcode check could not be loaded', loadError)
      isCheckUnavailable = true
    }
  ).then(() => { if (!isStopped) onCheckLoaded() })

  return {
    rootElement,
    showPasscode(passcodeText) { showResult(judgePasscode(passcodeText)) },
    checkWhetherIsAccepted: (passcodeText) => judgePasscode(passcodeText).commonnessState === 'met',
    stop() { isStopped = true }
  }
}
