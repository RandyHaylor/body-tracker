// "App settings", for the whole app: a link to the cycle's own settings, when it locks, the temperature
// unit, the keyboard, signing in to Google again, its style, its colors and the debug bar. The choices are in
// src/options/appOptions.json, those of the keyboard in src/secureInput/. Every tap is saved and used right away.
//
// Signature: renderAppOptionsScreen(rootElement, applicationState, eventCallbacks)
//   applicationState: { deviceSpecificSettings|null, hasCycle: a cycle is set up,
//                       scrollPosition?: where the screen was before a change }
//   eventCallbacks:   { onOptionChangeRequested(changedSettings, readScrollPosition): shows the
//                       screen anew, onCycleSettingsRequested(), onBackRequested(),
//                     onUpdateCheckRequested(): Promise, see offerAppUpdateWhenAvailable.js }
// Returns a cleanup function.

import appOptions from '../../../options/appOptions.json' with { type: 'json' }
import appVersion from '../../../options/appVersion.json' with { type: 'json' }
import { checkWhetherLightModeIsSupported } from '../../../options/checkWhetherLightModeIsSupported.js'
import { readShownAppStyle } from '../../../options/readShownAppStyle.js'
import { createDefaultDeviceSpecificUserSettings } from '../../../persistence/createDefaultDeviceSpecificUserSettings.js'
import { renderSecureKeyboardSwitches } from '../../../secureInput/renderSecureKeyboardSwitches.js'
import { appendHelpLinks } from '../../widgets/helpLinks/appendHelpLinks.js'
import { renderCustomColorPicker } from '../../widgets/customColorPicker/renderCustomColorPicker.js'

const UPDATE_RESULT_TEXTS = {
  offered: () => '',
  latest: () => 'You have the latest version, ' + appVersion.number + '.',
  noConnection: () => 'It could not be checked. Is there an internet connection?',
  notReady: () => 'It can\'t be checked yet. Close the app, open it again and try once more.'
}

const OWN_COLOR_ROLES = [
  ['primary', 'Primary', 'Main buttons, what is selected, and the keyboard.'],
  ['secondary', 'Secondary', 'Outlines, switches and links.']
]

const RECONNECT_NOTES = [
  'Google’s sign-in runs out after about an hour. With this on, your next tap anywhere in the app signs in again and syncs. Google’s window opens for a moment.',
  'With this off, that window never opens by itself. Once the sign-in has run out, your changes stay only on this device until you tap the sync status at the top of Home.'
]

const DEBUG_BAR_NOTES = [
  'A thin bar at the top of every screen. Its log lists what the app did and what went wrong.',
  'The log is also kept with this off, until the app is closed.'
]

export function renderAppOptionsScreen(rootElement, applicationState, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument
  const { lockAfterMinutes, temperatureUnit, colorMode, colorPaletteId, customColors, googleDriveReconnectsAutomatically, debugBarIsShown } = { ...createDefaultDeviceSpecificUserSettings(), ...applicationState.deviceSpecificSettings }
  let removeColorPicker = () => {}
  rootElement.replaceChildren()
  rootElement.classList.add('bt-app-options-shell')

  function appendElement(containerElement, tagName, className, textContent) {
    const createdElement = ownerDocument.createElement(tagName)
    createdElement.className = className
    if (textContent !== undefined) createdElement.textContent = textContent
    if (tagName === 'button') createdElement.type = 'button'
    containerElement.appendChild(createdElement)
    return createdElement
  }

  function appendCard(titleText, noteText) {
    const cardElement = appendElement(contentElement, 'section', 'bt-app-options-card')
    appendElement(cardElement, 'h3', 'bt-app-options-card-title', titleText)
    appendElement(cardElement, 'p', 'bt-app-options-note', noteText)
    return appendElement(cardElement, 'div', 'bt-app-options-choices')
  }

  // Read once the change is saved: someone may scroll on until then.
  const requestChange = (changedSettings) => eventCallbacks.onOptionChangeRequested(changedSettings, () => contentElement.scrollTop)

  function appendChoice(choicesElement, choiceText, isChosen, changedSettings) {
    const choiceButton = appendElement(choicesElement, 'button', 'bt-app-options-choice', choiceText)
    choiceButton.setAttribute('aria-pressed', String(isChosen))
    choiceButton.addEventListener('click', () => requestChange(changedSettings))
    return choiceButton
  }

  function appendSwitchCard(titleText, switchText, noteTexts, settingName, isOn, className = '') {
    const switchCard = appendElement(contentElement, 'section', 'bt-app-options-card')
    appendElement(switchCard, 'h3', 'bt-app-options-card-title', titleText)
    const switchButton = appendElement(switchCard, 'button', (className + ' secure-keyboard-settings-switch').trim())
    switchButton.setAttribute('role', 'switch')
    switchButton.setAttribute('aria-checked', String(isOn))
    const switchTextElement = appendElement(switchButton, 'span', 'secure-keyboard-settings-text')
    appendElement(switchTextElement, 'strong', '', switchText)
    for (const oneNote of noteTexts) appendElement(switchTextElement, 'span', 'secure-keyboard-settings-note', oneNote)
    appendElement(switchButton, 'span', 'secure-keyboard-settings-knob')
    switchButton.addEventListener('click', () => requestChange({ [settingName]: !isOn }))
  }

  const contentElement = appendElement(rootElement, 'div', 'bt-app-options-content bt-scrolling-content')
  appendElement(contentElement, 'h2', 'bt-app-options-title', 'App settings')
  appendElement(contentElement, 'p', 'bt-app-options-version', 'Version ' + appVersion.number)

  if (applicationState.hasCycle) {
    const cycleButton = appendElement(contentElement, 'button', 'bt-app-options-card bt-app-options-link')
    appendElement(cycleButton, 'span', 'bt-app-options-card-title', 'Cycle settings')
    appendElement(cycleButton, 'span', 'bt-app-options-note', 'Estimates, colors and words of your cycle.')
    cycleButton.addEventListener('click', () => eventCallbacks.onCycleSettingsRequested())
  }

  const lockChoices = appendCard('Lock after', 'How long the app can be left alone before it locks and asks for your passcode.')
  for (const oneMinuteCount of appOptions.lockAfterMinutes.choices) {
    appendChoice(lockChoices, oneMinuteCount + ' min', oneMinuteCount === lockAfterMinutes, { lockAfterMinutes: oneMinuteCount })
  }

  const unitChoices = appendCard('Temperature', 'The unit for entering and showing temperatures.')
  for (const oneUnit of appOptions.temperatureUnit.choices) {
    appendChoice(unitChoices, '°' + oneUnit, oneUnit === temperatureUnit, { temperatureUnit: oneUnit })
  }

  const keyboardCard = appendElement(contentElement, 'section', 'bt-app-options-card bt-app-options-keyboard')
  appendElement(keyboardCard, 'h3', 'bt-app-options-card-title', 'Keyboard settings')
  const cleanupKeyboardSwitches = renderSecureKeyboardSwitches(keyboardCard, rootElement)

  // The class: a tap on it signs in to nothing (renewGoogleSignInAtEveryTap.js).
  appendSwitchCard('Google Drive sync', 'Reconnect to Google and sync on any tap', RECONNECT_NOTES, 'googleDriveReconnectsAutomatically', googleDriveReconnectsAutomatically, 'bt-app-options-reconnect-switch')

  const shownStyle = readShownAppStyle(applicationState.deviceSpecificSettings)
  // Older browsers can only show Basic, in the dark mode.
  if (checkWhetherLightModeIsSupported()) {
    const styleChoices = appendCard('Style', 'How the whole app looks. Used on all devices with your data.')
    for (const { id, name } of appOptions.appStyles) appendChoice(styleChoices, name, id === shownStyle.id, { appStyleId: id })
    const modeChoices = appendCard('Appearance', 'System looks the way your phone or computer is set.')
    for (const { id, name } of appOptions.colorMode.choices) appendChoice(modeChoices, name, id === colorMode, { colorMode: id })
  }

  const paletteChoices = appendCard('Colors', shownStyle.ownColors
    ? shownStyle.name + ' has its own colors. Pick another style to choose the colors yourself.'
    : 'Used on all devices with your data. Topics and cycle phases keep their own colors.')
  function appendPalette(paletteId, paletteName, { primary, secondary }, changedSettings) {
    const paletteButton = appendChoice(paletteChoices, paletteName, paletteId === colorPaletteId, changedSettings)
    paletteButton.classList.add('bt-app-options-palette')
    paletteButton.style.setProperty('--palette-primary', primary)
    paletteButton.style.setProperty('--palette-secondary', secondary)
  }
  const { primary: usedPrimary, secondary: usedSecondary } = appOptions.colorPalettes.find(({ id }) => id === colorPaletteId) || appOptions.colorPalettes[0]
  const ownColors = customColors || { primary: usedPrimary, secondary: usedSecondary }
  if (!shownStyle.ownColors) appendAllPalettes()

  function appendAllPalettes() {
    for (const onePalette of appOptions.colorPalettes) appendPalette(onePalette.id, onePalette.name, onePalette, { colorPaletteId: onePalette.id })
    // The user's own colors start as the ones in use.
    appendPalette('custom', 'Custom', ownColors, { colorPaletteId: 'custom', customColors: ownColors })
    if (colorPaletteId === 'custom') appendOwnColors()
  }

  function appendOwnColors() {
    const ownColorsElement = appendElement(paletteChoices.parentElement, 'div', 'bt-app-options-own-colors')
    for (const [colorRole, roleName, roleNote] of OWN_COLOR_ROLES) {
      const colorButton = appendElement(ownColorsElement, 'button', 'bt-app-options-own-color', roleName)
      colorButton.style.setProperty('--own-color', ownColors[colorRole])
      colorButton.addEventListener('click', () => openColorPicker(colorRole, roleName))
      appendElement(ownColorsElement, 'p', 'bt-app-options-note', roleNote)
    }
  }

  function openColorPicker(colorRole, roleName) {
    removeColorPicker()
    removeColorPicker = renderCustomColorPicker(rootElement, { titleText: roleName + ' color', startColor: ownColors[colorRole] }, {
      onColorChosen(pickedColor) {
        requestChange({ colorPaletteId: 'custom', customColors: { ...ownColors, [colorRole]: pickedColor } })
      },
      onCancelled() { removeColorPicker() }
    })
  }

  appendSwitchCard('Debug bar', 'Show the debug bar', DEBUG_BAR_NOTES, 'debugBarIsShown', debugBarIsShown)

  const aboutCard = appendElement(contentElement, 'section', 'bt-app-options-card')
  appendElement(aboutCard, 'h3', 'bt-app-options-card-title', 'About Body Tracker')
  const updateButton = appendElement(aboutCard, 'button', 'bt-app-options-choice bt-app-options-update-button', 'Check for update')
  const updateStatus = appendElement(aboutCard, 'p', 'bt-app-options-note')
  updateStatus.setAttribute('role', 'status')
  updateButton.addEventListener('click', async function checkForUpdate() {
    updateButton.disabled = true
    updateStatus.textContent = 'Checking…'
    const answer = await eventCallbacks.onUpdateCheckRequested()
    updateStatus.textContent = UPDATE_RESULT_TEXTS[answer.result](answer)
    updateButton.disabled = false
  })
  appendHelpLinks(aboutCard)

  const actionBarElement = appendElement(rootElement, 'div', 'bt-fixed-bottom-action-bar')
  appendElement(actionBarElement, 'button', 'bt-themed-back-button', 'Back').addEventListener('click', () => eventCallbacks.onBackRequested())
  contentElement.scrollTop = applicationState.scrollPosition || 0

  return function cleanupAppOptionsScreen() {
    cleanupKeyboardSwitches()
    rootElement.classList.remove('bt-app-options-shell')
    rootElement.replaceChildren()
  }
}
