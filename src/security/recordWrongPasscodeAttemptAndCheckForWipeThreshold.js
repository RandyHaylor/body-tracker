// V1 contract: maxFailedAttempts = 10 (App.vue:1117 in v1). On the 10th wrong
// attempt, the LockScreen emits 'wipe-all-data'. A correct attempt resets the
// counter (handleLockScreenUnlock restarts monitoring; the failed-attempts
// state lives only across consecutive wrongs).

import { logStep } from '../logging/logStep.js';

const MAX_FAILED_ATTEMPTS_BEFORE_WIPE = 10;

let failedAttemptCount = 0;

export function recordWrongPasscodeAttemptAndCheckForWipeThreshold() {
  failedAttemptCount += 1;
  const remainingAttemptCount = Math.max(0, MAX_FAILED_ATTEMPTS_BEFORE_WIPE - failedAttemptCount);
  logStep('A wrong passcode was counted', { 'tries left': remainingAttemptCount });
  return {
    shouldWipeAllUserData: failedAttemptCount >= MAX_FAILED_ATTEMPTS_BEFORE_WIPE,
    remainingAttemptCount,
  };
}

export function recordCorrectPasscodeAttemptToResetWipeCounter() {
  failedAttemptCount = 0;
}

// Exported for test setup so each test starts with a clean counter.
export function resetFailedPasscodeAttemptCounterForTests() {
  failedAttemptCount = 0;
}
