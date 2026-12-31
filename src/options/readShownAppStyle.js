// The style the app is shown in, from appOptions.json: the chosen one, or the first. The
// styles need light-dark(), so a browser without it shows Basic.

import appOptions from './appOptions.json' with { type: 'json' }
import { checkWhetherLightModeIsSupported } from './checkWhetherLightModeIsSupported.js'

export function readShownAppStyle(deviceSpecificSettings) {
  const findStyle = (styleId) => appOptions.appStyles.find(({ id }) => id === styleId)
  if (!checkWhetherLightModeIsSupported()) return findStyle('basic')
  return findStyle(deviceSpecificSettings?.appStyleId) || appOptions.appStyles[0]
}
