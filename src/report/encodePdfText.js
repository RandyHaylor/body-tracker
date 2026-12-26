// Text for a PDF, as hexadecimal: that needs no escaping, whatever the user typed.

import { encodePdfCharacter } from './encodePdfCharacter.js'

export function encodePdfText(text) {
  return '<' + Array.from(text).map((oneCharacter) => encodePdfCharacter(oneCharacter).toString(16).padStart(2, '0')).join('') + '>'
}
