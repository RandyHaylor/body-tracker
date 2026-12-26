// The code of a character in the encoding of the PDF's built-in font. What that
// lacks is shown as "?".

// Characters the encoding keeps at codes 128 to 159.
const SPECIAL_CHARACTER_CODES = {
  '€': 128, '…': 133, '‘': 145, '’': 146, '“': 147, '”': 148, '•': 149, '–': 150, '—': 151
}

export function encodePdfCharacter(character) {
  const characterCode = SPECIAL_CHARACTER_CODES[character] || character.codePointAt(0)
  const isKnown = SPECIAL_CHARACTER_CODES[character] || (characterCode >= 32 && characterCode < 127) || (characterCode >= 160 && characterCode < 256)
  return isKnown ? characterCode : '?'.charCodeAt(0)
}
