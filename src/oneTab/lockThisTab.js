// This tab lost its place to another one: covers the screen at once, lets saves
// that were begun finish, drops the unlocked data and reloads. The reload removes
// whatever else was in memory, ends a running Drive upload, and makes sure that an
// answer from Google's sign-in window finds nobody. After it, history.state tells
// checkWhetherThisTabMayRunApp what to say.

import { renderOtherTabScreen } from '../ui/views/otherTabScreen/renderOtherTabScreen.js'
import { appPlaceState } from './appPlaceState.js'
import { buildSavingLockName } from './buildSavingLockName.js'
import { requestLockWithinTime } from './requestLockWithinTime.js'

const LONGEST_WAIT_MILLISECONDS = 10000

export async function lockThisTab(rootElement, { dropSession, reloadPage }) {
  renderOtherTabScreen(rootElement, { placeWasLost: true, isWaiting: true })
  await requestLockWithinTime(buildSavingLockName(appPlaceState.token), LONGEST_WAIT_MILLISECONDS, () => {}).catch(() => {})
  dropSession()
  history.replaceState({ appPlaceWasLost: true, changeWasRefused: appPlaceState.changeWasRefused }, '')
  reloadPage()
}
