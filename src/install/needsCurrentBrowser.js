// Can only be loaded by a browser that is new enough for the app: importing JSON is
// the newest thing the app's code needs. In an older one, loading it fails with a
// SyntaxError.

import currentBrowser from './currentBrowser.json' with { type: 'json' }

export const browserIsCurrent = Boolean(currentBrowser)
