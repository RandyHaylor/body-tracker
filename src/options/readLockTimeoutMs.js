// How long without activity before the app locks: the user's choice, or the
// standard time (see appOptions.json).

import appOptions from './appOptions.json' with { type: 'json' }

export function readLockTimeoutMs(deviceSpecificSettings) {
  const chosenMinutes = deviceSpecificSettings && deviceSpecificSettings.lockAfterMinutes
  return (chosenMinutes || appOptions.lockAfterMinutes.standard) * 60 * 1000
}
