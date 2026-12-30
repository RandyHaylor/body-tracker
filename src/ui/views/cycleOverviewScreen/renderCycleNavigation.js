// The bottom of every view of the cycle: today in one line, the menu of all views, and
// Back (user, 2026-12-29).
//
// Signature: renderCycleNavigation(footerElement, navigationState, { onViewPicked(viewName), onBackRequested() })
//   navigationState: { cycleStatus, todayDate, cycleWords, shownViewName }
// Returns { showToday(cycleWords): after the words changed, cleanupNavigation() }.

import { buildMoonAsLetterCSvgMarkup } from '../../widgets/cycleWordmark/buildMoonAsLetterCSvgMarkup.js'
import { describeCycleToday } from './describeCycleToday.js'
import { renderViewMenu } from './renderViewMenu.js'

const VIEW_NAMES = ['Calendar', 'Overview', 'Entries', 'Reports', 'Settings']

export function renderCycleNavigation(footerElement, { cycleStatus, todayDate, cycleWords, shownViewName }, eventCallbacks) {
  const ownerDocument = footerElement.ownerDocument
  function appendElement(parentElement, tagName, className, textContent) {
    const createdElement = ownerDocument.createElement(tagName)
    createdElement.className = className
    if (textContent !== undefined) createdElement.textContent = textContent
    if (tagName === 'button') createdElement.type = 'button'
    parentElement.appendChild(createdElement)
    return createdElement
  }
  const todayElement = appendElement(footerElement, 'p', 'bt-cycle-overview-today')
  const showToday = (shownWords) => { todayElement.textContent = describeCycleToday(cycleStatus, todayDate, shownWords) }
  showToday(cycleWords)
  const navigationRow = appendElement(footerElement, 'div', 'bt-cycle-overview-navigation-row')
  const cleanupNavigation = renderViewMenu(navigationRow, { viewNames: VIEW_NAMES, shownViewName }, { onViewPicked: eventCallbacks.onViewPicked })
  appendElement(navigationRow, 'span', 'bt-cycle-overview-moon').innerHTML = buildMoonAsLetterCSvgMarkup()
  appendElement(navigationRow, 'button', 'bt-themed-back-button bt-cycle-overview-back-button', 'Back')
    .addEventListener('click', () => eventCallbacks.onBackRequested())
  return { showToday, cleanupNavigation }
}
