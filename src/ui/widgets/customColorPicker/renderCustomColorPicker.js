// Picks any color, without a native input: a square for how strong and how
// bright it is, and a bar for the color itself. Both work by touch, by mouse and
// with the arrow keys. A sample shows the color with the text the app puts on it.
//
// Signature: renderCustomColorPicker(rootElement, { titleText, startColor (hex) }, eventCallbacks)
//   eventCallbacks: { onColorChosen(hexColor), onCancelled() }
// Returns a function that removes it.

import { convertHexColorToHsv } from '../../../colors/convertHexColorToHsv.js'
import { convertHsvToHexColor } from '../../../colors/convertHsvToHexColor.js'
import { pickReadableTextColor } from '../../../colors/pickReadableTextColor.js'

const LARGEST_HUE = 359.9
const HUE_KEY_STEP = 3
const SHARE_KEY_STEP = 0.02
const KEY_DIRECTIONS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }

const clampShare = (share) => Math.min(1, Math.max(0, share))
const formatPercent = (share) => Math.round(share * 100) + '%'

export function renderCustomColorPicker(rootElement, { titleText, startColor }, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument
  let { hue, saturation, brightness } = convertHexColorToHsv(startColor)

  function appendElement(parentElement, tagName, className, textContent) {
    const createdElement = ownerDocument.createElement(tagName)
    createdElement.className = className
    if (textContent !== undefined) createdElement.textContent = textContent
    if (tagName === 'button') createdElement.type = 'button'
    parentElement.appendChild(createdElement)
    return createdElement
  }

  // onMoved(shareFromLeft, shareFromBottom) after a touch, onKeyMoved(-1 to 1, -1 to 1) after an arrow key.
  function appendSlider(className, sliderLabel, onMoved, onKeyMoved) {
    const sliderElement = appendElement(contentElement, 'div', className)
    sliderElement.setAttribute('role', 'slider')
    sliderElement.setAttribute('aria-label', sliderLabel)
    sliderElement.tabIndex = 0
    let isHeld = false
    function followPointer({ clientX, clientY }) {
      const { left, top, width, height } = sliderElement.getBoundingClientRect()
      onMoved(clampShare((clientX - left) / width), 1 - clampShare((clientY - top) / height))
      showColor()
    }
    sliderElement.addEventListener('pointerdown', function holdSlider(pointerEvent) {
      isHeld = true
      if (sliderElement.setPointerCapture && pointerEvent.pointerId !== undefined) sliderElement.setPointerCapture(pointerEvent.pointerId)
      followPointer(pointerEvent)
    })
    sliderElement.addEventListener('pointermove', (pointerEvent) => { if (isHeld) followPointer(pointerEvent) })
    for (const endEventName of ['pointerup', 'pointercancel']) sliderElement.addEventListener(endEventName, () => { isHeld = false })
    sliderElement.addEventListener('keydown', function moveWithKeys(keyEvent) {
      const keyDirection = KEY_DIRECTIONS[keyEvent.key]
      if (!keyDirection) return
      keyEvent.preventDefault()
      onKeyMoved(...keyDirection)
      showColor()
    })
    appendElement(sliderElement, 'span', 'bt-custom-color-picker-handle')
    return sliderElement
  }

  const overlayElement = appendElement(rootElement, 'div', 'bt-custom-color-picker bt-pop-up')
  const cardElement = appendElement(overlayElement, 'div', 'bt-custom-color-picker-card bt-pop-up-card')
  const contentElement = appendElement(cardElement, 'div', 'bt-custom-color-picker-content bt-scrolling-content')
  cardElement.setAttribute('role', 'dialog')
  cardElement.setAttribute('aria-label', titleText)
  appendElement(contentElement, 'h3', 'bt-custom-color-picker-title', titleText)
  const squareElement = appendSlider('bt-custom-color-picker-square', 'Strength and brightness', function moveInSquare(fromLeft, fromBottom) {
    saturation = fromLeft
    brightness = fromBottom
  }, function stepInSquare(stepRight, stepUp) {
    saturation = clampShare(saturation + stepRight * SHARE_KEY_STEP)
    brightness = clampShare(brightness + stepUp * SHARE_KEY_STEP)
  })
  const hueElement = appendSlider('bt-custom-color-picker-hue', 'Color', function moveOnBar(fromLeft) {
    hue = Math.min(LARGEST_HUE, fromLeft * 360)
  }, function stepOnBar(stepRight, stepUp) {
    hue = (hue + (stepRight + stepUp) * HUE_KEY_STEP + 360) % 360
  })
  hueElement.setAttribute('aria-valuemin', '0')
  hueElement.setAttribute('aria-valuemax', '360')
  const sampleElement = appendElement(contentElement, 'p', 'bt-custom-color-picker-sample', 'Sample')
  const buttonRow = appendElement(cardElement, 'div', 'bt-custom-color-picker-buttons bt-fixed-bottom-action-bar')
  appendElement(buttonRow, 'button', 'bt-themed-back-button', 'Cancel').addEventListener('click', () => eventCallbacks.onCancelled())
  appendElement(buttonRow, 'button', 'bt-custom-color-picker-use-button', 'Use this color')
    .addEventListener('click', () => eventCallbacks.onColorChosen(readColor()))

  function readColor() { return convertHsvToHexColor({ hue, saturation, brightness }) }

  function showColor() {
    const pickedColor = readColor()
    overlayElement.style.setProperty('--picked-color', pickedColor)
    overlayElement.style.setProperty('--picked-hue-color', convertHsvToHexColor({ hue, saturation: 1, brightness: 1 }))
    overlayElement.style.setProperty('--picked-text-color', pickReadableTextColor(pickedColor))
    squareElement.style.setProperty('--handle-left', formatPercent(saturation))
    squareElement.style.setProperty('--handle-top', formatPercent(1 - brightness))
    squareElement.setAttribute('aria-valuetext', 'Strength ' + formatPercent(saturation) + ', brightness ' + formatPercent(brightness))
    hueElement.style.setProperty('--handle-left', formatPercent(hue / 360))
    hueElement.setAttribute('aria-valuenow', String(Math.round(hue)))
    sampleElement.setAttribute('aria-label', 'Sample, ' + pickedColor)
  }
  showColor()

  return function removeCustomColorPicker() {
    overlayElement.remove()
  }
}
