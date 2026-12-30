// The colors of the calendar, each picked from a fixed list, so that nobody who sees the
// screen knows what it shows (user, 2026-12-29). Estimates follow with a lighter version.
//
// Signature: renderCycleColorsCard(cardElement, cycle, { onColorsChanged(pickedColors) })

import cycleColors from '../../../policy/cycleColors.json' with { type: 'json' }

const COLORED_PARTS = [
  { partName: 'period', label: 'Period', phaseType: 'menstrual' }, { partName: 'spotting', label: 'Spotting' },
  { partName: 'follicular', label: 'Follicular', phaseType: 'follicular' }, { partName: 'luteal', label: 'Luteal', phaseType: 'luteal' },
  { partName: 'ovulation', label: 'Ovulation' }
]

export function renderCycleColorsCard(cardElement, cycle, { onColorsChanged }) {
  const ownerDocument = cardElement.ownerDocument
  const pickedColors = cycle.pickedColors || {}
  let openedPartName = null
  function appendElement(parentElement, tagName, className, textContent) {
    const createdElement = ownerDocument.createElement(tagName)
    createdElement.className = className
    if (textContent !== undefined) createdElement.textContent = textContent
    if (tagName === 'button') createdElement.type = 'button'
    parentElement.appendChild(createdElement)
    return createdElement
  }
  const listElement = appendElement(cardElement, 'div', 'bt-cycle-colors')
  appendElement(cardElement, 'p', 'bt-cycle-overview-note', 'The lighter color is for estimates. It always follows the one you pick.')

  function appendColorList(partName) {
    const colorList = appendElement(listElement, 'div', 'bt-cycle-colors-list')
    for (const { colorName, solid, faint } of cycleColors.colors) {
      const colorButton = appendElement(colorList, 'button', 'bt-cycle-colors-choice')
      const sampleElement = appendElement(colorButton, 'i', 'bt-cycle-colors-sample')
      sampleElement.style.setProperty('--sample-solid', solid)
      sampleElement.style.setProperty('--sample-faint', 'light-dark(' + faint.light + ', ' + faint.dark + ')')
      appendElement(colorButton, 'span', '', colorName)
      colorButton.setAttribute('aria-pressed', String(pickedColors[partName] === colorName))
      colorButton.addEventListener('click', () => onColorsChanged({ ...pickedColors, [partName]: colorName }))
    }
  }
  function rerenderList() {
    listElement.replaceChildren()
    for (const { partName, label, phaseType } of COLORED_PARTS) {
      const partButton = appendElement(listElement, 'button', 'bt-cycle-colors-part' + (phaseType ? ' bt-cycle-overview-phase--' + phaseType : ''))
      partButton.setAttribute('aria-expanded', String(openedPartName === partName))
      appendElement(partButton, 'span', '', label)
      appendElement(partButton, 'i', 'bt-cycle-colors-chip bt-cycle-colors-chip--' + (phaseType ? 'solid' : partName))
      appendElement(partButton, 'i', 'bt-cycle-colors-chip' + (phaseType ? ' bt-cycle-colors-chip--faint' : ''))
      appendElement(partButton, 'span', 'bt-cycle-colors-arrow', '›')
      partButton.addEventListener('click', function openOrCloseColors() {
        openedPartName = openedPartName === partName ? null : partName
        rerenderList()
      })
      if (openedPartName === partName) appendColorList(partName)
    }
  }
  rerenderList()
}
