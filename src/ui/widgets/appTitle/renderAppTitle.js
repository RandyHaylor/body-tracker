// The name of the app with its moon, as in the menu bar of the info site.

import { buildMoonAsLetterCSvgMarkup } from '../cycleWordmark/buildMoonAsLetterCSvgMarkup.js'

export function renderAppTitle(parentElement) {
  const titleElement = parentElement.ownerDocument.createElement('h1')
  titleElement.className = 'bt-app-title'
  titleElement.innerHTML = 'Body Tracker ' + buildMoonAsLetterCSvgMarkup()
  parentElement.appendChild(titleElement)
}
