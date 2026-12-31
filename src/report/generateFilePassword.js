// A random password for an exported file, like "k7mfp-x2vqn-9htbw": three groups that are easy
// to read out and to type, without characters that look alike (i, l, o, 0, 1). 31 characters
// in 15 places are about 74 bits.

const CHARACTERS = 'abcdefghjkmnpqrstuvwxyz23456789'
const GROUP_COUNT = 3
const GROUP_LENGTH = 5
// Bytes from here on are thrown away; else the first characters would come more often.
const FIRST_UNUSED_BYTE = 256 - 256 % CHARACTERS.length

function pickRandomCharacter() {
  const [randomByte] = globalThis.crypto.getRandomValues(new Uint8Array(1))
  return randomByte < FIRST_UNUSED_BYTE ? CHARACTERS[randomByte % CHARACTERS.length] : pickRandomCharacter()
}

export function generateFilePassword() {
  return Array.from({ length: GROUP_COUNT }, () => Array.from({ length: GROUP_LENGTH }, pickRandomCharacter).join('')).join('-')
}
