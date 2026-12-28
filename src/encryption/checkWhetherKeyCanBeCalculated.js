// Whether this browser can calculate Argon2id at all: a trial with the small example of
// RFC 9106. It takes much less time than a real key, but needs the same files and
// asks for the same amount of memory.

import { askArgon2idWorker } from './askArgon2idWorker.js'
import { logProblem } from '../logging/logProblem.js'

export async function checkWhetherKeyCanBeCalculated() {
  try {
    return (await askArgon2idWorker({ isTrial: true })).isRight
  } catch (trialError) {
    logProblem('This browser can not calculate the key', trialError)
    return false
  }
}
