// Installs the v1 inactivity-timer listeners (useInactivityTimer.ts:31-35) on
// `document` and starts a countdown that fires `onInactivityTimeoutExpired`
// after `timeoutDurationMs`. Returns an unsubscribe function that removes
// the listeners and clears the pending timeout.
//
// V1 quirks preserved verbatim:
//   - Reset events: pointerdown, pointermove, keydown, scroll, touchstart.
//     No mousemove, no click.
//   - Default timeout: 10 minutes = 600000 ms (App.vue:78 in v1).
//   - Listeners are attached on `document` (not `window`).
//
// Timers stand still while a phone sleeps or the app is in the background. So
// the time since the last activity is also checked on return, and by the first
// touch, before that counts as new activity. A clock that was set back would hide
// that time, so it locks as well.

const DEFAULT_INACTIVITY_TIMEOUT_DURATION_MS = 10 * 60 * 1000;

// Phones correct their clock by a little now and then. That must not lock.
const ALLOWED_CLOCK_CORRECTION_MS = 60 * 1000;

const RESET_EVENT_NAMES = [
  'pointerdown',
  'pointermove',
  'keydown',
  'scroll',
  'touchstart',
];

export function startTrackingUserActivityForInactivityLock(
  onInactivityTimeoutExpired,
  optionalConfigOverrides
) {
  const timeoutDurationMs =
    (optionalConfigOverrides && optionalConfigOverrides.timeoutDurationMs) ||
    DEFAULT_INACTIVITY_TIMEOUT_DURATION_MS;

  let pendingTimeoutId = null;
  let isStopped = false;
  let lastActivityAtMs = Date.now();

  function armTimeout() {
    if (pendingTimeoutId !== null) {
      clearTimeout(pendingTimeoutId);
    }
    lastActivityAtMs = Date.now();
    pendingTimeoutId = setTimeout(expire, timeoutDurationMs);
  }

  function expire() {
    stopTracking();
    onInactivityTimeoutExpired();
  }

  function checkWhetherTimeHasPassed() {
    const passedMs = Date.now() - lastActivityAtMs;
    return passedMs >= timeoutDurationMs || passedMs < -ALLOWED_CLOCK_CORRECTION_MS;
  }

  function handleUserActivity() {
    if (isStopped) return;
    if (checkWhetherTimeHasPassed()) expire();
    else armTimeout();
  }

  function handleReturnToApp() {
    if (!isStopped && document.visibilityState === 'visible' && checkWhetherTimeHasPassed()) expire();
  }

  for (const eventName of RESET_EVENT_NAMES) {
    document.addEventListener(eventName, handleUserActivity);
  }
  document.addEventListener('visibilitychange', handleReturnToApp);

  armTimeout();

  function stopTracking() {
    isStopped = true;
    document.removeEventListener('visibilitychange', handleReturnToApp);
    for (const eventName of RESET_EVENT_NAMES) {
      document.removeEventListener(eventName, handleUserActivity);
    }
    if (pendingTimeoutId !== null) {
      clearTimeout(pendingTimeoutId);
      pendingTimeoutId = null;
    }
  }

  return stopTracking;
}
