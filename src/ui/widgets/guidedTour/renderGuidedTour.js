// Tips over a screen, one at a time, each pointing at the part it is about.
// The texts come from a JSON file (see src/tutorials/README.md). Until it ends,
// the screen below cannot be tapped.
//
// Signature: renderGuidedTour(rootElement, tour, eventCallbacks)
//   tour:           { steps: [{ id, element?: CSS selector in rootElement, title, text }],
//                     finishButtonText }. {source:explanationId} in a text becomes a
//                   source number (see createSourceNumbers.js).
//   eventCallbacks: { onFinished() }, after the last tip or Skip
// Returns a function that removes the tour.

import { createSourceNumbers } from '../sourceNumbers/createSourceNumbers.js'

const SPACE_AROUND_TARGET_PX = 6
const CORNER_RADIUS_PX = 14
const SPACE_TO_TIP_PX = 14
const SPACE_TO_SCREEN_EDGE_PX = 12

const limitTo = (wantedNumber, lowestNumber, highestNumber) => Math.max(lowestNumber, Math.min(wantedNumber, highestNumber))

// One rectangle per row of elements, so that days of a phase that go over
// several weeks do not highlight the other days of those weeks. Measured from
// the left edge of the tour: on a wide screen the app is in the middle.
function measureRows(targetElements, tourLeft) {
  const rowsByTop = new Map()
  for (const targetElement of targetElements) {
    const targetPlace = targetElement.getBoundingClientRect()
    const { top, bottom } = targetPlace
    const left = targetPlace.left - tourLeft
    const right = targetPlace.right - tourLeft
    const rowKey = Math.round(top)
    const knownRow = rowsByTop.get(rowKey) || { top, left, bottom, right }
    rowsByTop.set(rowKey, { top, left: Math.min(knownRow.left, left), bottom: Math.max(knownRow.bottom, bottom), right: Math.max(knownRow.right, right) })
  }
  return [...rowsByTop.values()].map(({ top, left, bottom, right }) => ({
    top: top - SPACE_AROUND_TARGET_PX, left: left - SPACE_AROUND_TARGET_PX, bottom: bottom + SPACE_AROUND_TARGET_PX, right: right + SPACE_AROUND_TARGET_PX
  }))
}

function drawRoundedRectangle({ top, left, bottom, right }) {
  const radius = Math.min(CORNER_RADIUS_PX, (right - left) / 2, (bottom - top) / 2)
  const corner = (endX, endY) => 'A' + radius + ' ' + radius + ' 0 0 1 ' + endX + ' ' + endY
  return 'M' + (left + radius) + ' ' + top + 'H' + (right - radius) + corner(right, top + radius)
    + 'V' + (bottom - radius) + corner(right - radius, bottom) + 'H' + (left + radius) + corner(left, bottom - radius)
    + 'V' + (top + radius) + corner(left + radius, top) + 'Z'
}

export function renderGuidedTour(rootElement, { steps, finishButtonText }, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument
  let shownStepIndex = 0
  let targetElements = []

  function appendElement(containerElement, tagName, className, textContent) {
    const createdElement = ownerDocument.createElement(tagName)
    createdElement.className = className
    if (textContent !== undefined) createdElement.textContent = textContent
    if (tagName === 'button') createdElement.type = 'button'
    containerElement.appendChild(createdElement)
    return createdElement
  }

  const tourElement = appendElement(rootElement, 'div', 'bt-guided-tour')
  // Darkens everything except the highlighted rows, and outlines those.
  const highlightElement = appendElement(tourElement, 'div', 'bt-guided-tour-highlight')
  highlightElement.innerHTML = '<svg aria-hidden="true"><path class="bt-guided-tour-shade" fill-rule="evenodd"/><path class="bt-guided-tour-outline"/></svg>'
  const [shadePath, outlinePath] = highlightElement.querySelectorAll('path')
  const tipElement = appendElement(tourElement, 'div', 'bt-guided-tour-tip')
  tipElement.setAttribute('role', 'dialog')
  tipElement.setAttribute('aria-live', 'polite')
  const arrowElement = appendElement(tourElement, 'div', 'bt-guided-tour-arrow')

  const tourStyle = ownerDocument.defaultView.getComputedStyle(tourElement)

  function placeTip() {
    const { left: tourLeft, width: screenWidth, height: screenHeight } = tourElement.getBoundingClientRect()
    // The clock, the notch and the home bar.
    const [spaceAbove, spaceUnder] = [tourStyle.paddingTop, tourStyle.paddingBottom].map((oneSpace) => parseFloat(oneSpace) || 0)
    const { width: tipWidth, height: tipHeight } = tipElement.getBoundingClientRect()
    if (targetElements.length === 0) {
      tipElement.style.top = (screenHeight - tipHeight) / 2 + 'px'
      tipElement.style.left = (screenWidth - tipWidth) / 2 + 'px'
      return
    }
    const rows = measureRows(targetElements, tourLeft)
    const rowsOutline = rows.map(drawRoundedRectangle).join('')
    outlinePath.setAttribute('d', rowsOutline)
    shadePath.setAttribute('d', 'M0 0H' + screenWidth + 'V' + screenHeight + 'H0Z' + rowsOutline)
    const target = { top: Math.min(...rows.map((oneRow) => oneRow.top)), bottom: Math.max(...rows.map((oneRow) => oneRow.bottom)) }
    const spaceBelow = screenHeight - target.bottom
    const isBelow = spaceBelow >= tipHeight + SPACE_TO_TIP_PX + SPACE_TO_SCREEN_EDGE_PX || spaceBelow >= target.top
    // The arrow points at the row next to the tip.
    const nearestRow = rows.find((oneRow) => (isBelow ? oneRow.bottom === target.bottom : oneRow.top === target.top))
    const targetCenter = (nearestRow.left + nearestRow.right) / 2
    const tipLeft = limitTo(targetCenter - tipWidth / 2, SPACE_TO_SCREEN_EDGE_PX, screenWidth - tipWidth - SPACE_TO_SCREEN_EDGE_PX)
    const tipTop = limitTo(
      isBelow ? target.bottom + SPACE_TO_TIP_PX : target.top - SPACE_TO_TIP_PX - tipHeight,
      spaceAbove + SPACE_TO_SCREEN_EDGE_PX, screenHeight - spaceUnder - tipHeight - SPACE_TO_SCREEN_EDGE_PX
    )
    tipElement.style.top = tipTop + 'px'
    tipElement.style.left = tipLeft + 'px'
    arrowElement.style.top = (isBelow ? tipTop : tipTop + tipHeight) + 'px'
    arrowElement.style.left = targetCenter + 'px'
  }

  function fillTipText(textElement, tipText) {
    const appendSourceNumber = createSourceNumbers(tourElement)
    // Every second part is what the brackets captured: an explanation id.
    tipText.split(/\{source:(\w+)\}/).forEach((textPart, partIndex) => {
      if (partIndex % 2 === 1) appendSourceNumber(textElement, textPart)
      else textElement.append(textPart)
    })
  }

  function appendStepButton(containerElement, className, buttonText, showNext) {
    appendElement(containerElement, 'button', className, buttonText).addEventListener('click', showNext)
  }

  function showStep(stepIndex) {
    shownStepIndex = stepIndex
    const { element, title, text } = steps[stepIndex]
    const isLastStep = stepIndex === steps.length - 1
    targetElements = element ? [...rootElement.querySelectorAll(element)] : []
    highlightElement.hidden = targetElements.length === 0
    arrowElement.hidden = targetElements.length === 0
    // Without a target there is no highlight to darken the rest.
    tourElement.classList.toggle('bt-guided-tour--about-everything', targetElements.length === 0)

    tipElement.replaceChildren()
    tipElement.setAttribute('aria-label', title)
    const headerRow = appendElement(tipElement, 'div', 'bt-guided-tour-header')
    appendElement(headerRow, 'span', 'bt-guided-tour-progress', stepIndex + 1 + ' of ' + steps.length)
    if (!isLastStep) appendStepButton(headerRow, 'bt-guided-tour-skip-button', 'Skip', eventCallbacks.onFinished)
    appendElement(tipElement, 'h3', 'bt-guided-tour-title', title)
    fillTipText(appendElement(tipElement, 'p', 'bt-guided-tour-text'), text)
    const buttonRow = appendElement(tipElement, 'div', 'bt-guided-tour-button-row')
    if (stepIndex > 0) appendStepButton(buttonRow, 'bt-guided-tour-back-button', 'Back', () => showStep(shownStepIndex - 1))
    appendStepButton(buttonRow, 'bt-guided-tour-next-button', isLastStep ? finishButtonText : 'Next', () => {
      if (isLastStep) eventCallbacks.onFinished()
      else showStep(shownStepIndex + 1)
    })

    if (targetElements.length > 0 && typeof targetElements[0].scrollIntoView === 'function') {
      targetElements[0].scrollIntoView({ block: 'center' })
    }
    placeTip()
  }

  const ownerWindow = ownerDocument.defaultView
  ownerWindow.addEventListener('resize', placeTip)
  showStep(0)

  return function removeGuidedTour() {
    ownerWindow.removeEventListener('resize', placeTip)
    tourElement.remove()
  }
}
