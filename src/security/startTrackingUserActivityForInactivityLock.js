// Installs the v1 inactivity-timer listeners (useInactivityTimer.ts:31-35) on
// `document` and starts a countdown that fires `onInactivityTimeoutExpired`
// after `timeoutDurationMs`. Returns an unsubscribe function that removes
// the listeners and clears the pending timeout.
//
// V1 quirks preserved verbatim:
//   - Reset events: pointerdown, pointermove, keydown, scroll, touchstart.
//     No mousemove, no click, no visibilitychange.
//   - Default timeout: 10 minutes = 600000 ms (App.vue:78 in v1).
//   - Listeners are attached on `document` (not `window`).

const DEFAULT_INACTIVITY_TIMEOUT_DURATION_MS = 10 * 60 * 1000;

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

  function armTimeout() {
    if (pendingTimeoutId !== null) {
      clearTimeout(pendingTimeoutId);
    }
    pendingTimeoutId = setTimeout(() => {
      pendingTimeoutId = null;
      onInactivityTimeoutExpired();
    }, timeoutDurationMs);
  }

  function handleUserActivity() {
    if (isStopped) return;
    armTimeout();
  }

  for (const eventName of RESET_EVENT_NAMES) {
    document.addEventListener(eventName, handleUserActivity);
  }

  armTimeout();

  return function stopTrackingUserActivityForInactivityLock() {
    isStopped = true;
    for (const eventName of RESET_EVENT_NAMES) {
      document.removeEventListener(eventName, handleUserActivity);
    }
    if (pendingTimeoutId !== null) {
      clearTimeout(pendingTimeoutId);
      pendingTimeoutId = null;
    }
  };
}
