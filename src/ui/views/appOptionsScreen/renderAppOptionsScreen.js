// "App settings", for the whole app: when it locks, the temperature
// unit, and its colors. The choices are in
// src/options/appOptions.json. Every tap is saved and used right away.
//
// Signature: renderAppOptionsScreen(rootElement, applicationState, eventCallbacks)
//   applicationState: { deviceSpecificSettings|null }
//   eventCallbacks:   { onOptionChangeRequested(changedSettings), onBackRequested() }
// Returns a cleanup function.

import appOptions from '../../../options/appOptions.json' with { type: 'json' }
import { createDefaultDeviceSpecificUserSettings } from '../../../persistence/createDefaultDeviceSpecificUserSettings.js'

export function renderAppOptionsScreen(rootElement, applicationState, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument
  const { lockAfterMinutes, temperatureUnit, colorPaletteId } = { ...createDefaultDeviceSpecificUserSettings(), ...applicationState.deviceSpecificSettings }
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

  function appendChoice(choicesElement, choiceText, isChosen, changedSettings) {
    const choiceButton = appendElement(choicesElement, 'button', 'bt-app-options-choice', choiceText)
    choiceButton.setAttribute('aria-pressed', String(isChosen))
    choiceButton.addEventListener('click', () => eventCallbacks.onOptionChangeRequested(changedSettings))
    return choiceButton
  }

  const contentElement = appendElement(rootElement, 'div', 'bt-app-options-content')
  appendElement(contentElement, 'h2', 'bt-app-options-title', 'App settings')

  const lockChoices = appendCard('Lock after', 'How long the app can be left alone before it locks and asks for your passcode.')
  for (const oneMinuteCount of appOptions.lockAfterMinutes.choices) {
    appendChoice(lockChoices, oneMinuteCount + ' min', oneMinuteCount === lockAfterMinutes, { lockAfterMinutes: oneMinuteCount })
  }

  const unitChoices = appendCard('Temperature', 'The unit for entering and showing temperatures.')
  for (const oneUnit of appOptions.temperatureUnit.choices) {
    appendChoice(unitChoices, '°' + oneUnit, oneUnit === temperatureUnit, { temperatureUnit: oneUnit })
  }

  const paletteChoices = appendCard('Colors', 'Used on this device. Topics and cycle phases keep their own colors.')
  for (const { id, name, colors } of appOptions.colorPalettes) {
    const paletteButton = appendChoice(paletteChoices, name, id === colorPaletteId, { colorPaletteId: id })
    paletteButton.classList.add('bt-app-options-palette')
    paletteButton.style.setProperty('--palette-accent', colors['--color-accent'])
    paletteButton.style.setProperty('--palette-bright', colors['--color-accent-bright'])
  }

  const actionBarElement = appendElement(rootElement, 'div', 'bt-fixed-bottom-action-bar')
  appendElement(actionBarElement, 'button', 'bt-themed-back-button', 'Back').addEventListener('click', () => eventCallbacks.onBackRequested())

  return function cleanupAppOptionsScreen() {
    rootElement.classList.remove('bt-app-options-shell')
    rootElement.replaceChildren()
  }
}
