// Puts the small crescent moon in front of a title. Every cycle page shows it
// somewhere; this is for titles without the word cycle, which would have the
// moon as its C (see fillTextWithCycleWordmark).

import { buildMoonAsLetterCSvgMarkup } from './buildMoonAsLetterCSvgMarkup.js'

export function prependSmallMoon(titleElement) {
  const moonElement = titleElement.ownerDocument.createElement('span')
  moonElement.className = 'bt-cycle-small-moon'
  moonElement.innerHTML = buildMoonAsLetterCSvgMarkup()
  titleElement.prepend(moonElement)
}
