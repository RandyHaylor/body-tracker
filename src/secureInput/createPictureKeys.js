// Keys that are pictures. The character is drawn on a canvas, and the button only
// has a random name. Which name means which character is kept in here.
//
// Signature: createPictureKeys(containerElement, onCharacterPressed)
//   buildKey(character, className): a button to put in containerElement
//   paintKeys(): draws them; call it after adding keys
//   changeCharacters(changeCharacter(character, keyIndex)): the same buttons get
//               other characters, new names and new pictures, so a screen reader
//               keeps its place
//   forgetKeys(): the names stop working; call it before building new ones
//   destroy()
// With random names turned off, each key also has a label for screen readers.

import KEY_LABELS from './keyLabels.json' with { type: 'json' }
import { repaintKeysWhenLooksChange } from './repaintKeysWhenLooksChange.js'
import { getSecureKeyboardSettings } from './secureKeyboardSettingsState.js'

const NAME_BYTE_COUNT = 8
// The same for all keys.
const LABEL_OF_EVERY_KEY = 'key'
// The picture's size, and how far down the characters stand, in font sizes.
const PICTURE_SIZE = 1.5
const BASELINE = 1.1

function generateRandomName() {
  return [...globalThis.crypto.getRandomValues(new Uint8Array(NAME_BYTE_COUNT))]
    .map((oneByte) => oneByte.toString(16).padStart(2, '0')).join('')
}

function describeCharacter(character) {
  if (KEY_LABELS.words[character]) return KEY_LABELS.words[character]
  return character !== character.toLowerCase() ? 'capital ' + character : character
}

function paintKey({ keyButton, canvasElement, character }) {
  const pageWindow = keyButton.ownerDocument.defaultView
  const { color, fontFamily, fontWeight, fontSize } = pageWindow.getComputedStyle(keyButton)
  const fontPixels = parseFloat(fontSize) || 16
  const pixelDensity = pageWindow.devicePixelRatio || 1
  const sideInDots = Math.round(fontPixels * PICTURE_SIZE * pixelDensity)
  canvasElement.width = sideInDots
  canvasElement.height = sideInDots
  // Exactly as large as its dots, so it stays sharp.
  canvasElement.style.width = canvasElement.style.height = sideInDots / pixelDensity + 'px'
  const context = canvasElement.getContext('2d')
  context.clearRect(0, 0, sideInDots, sideInDots)
  context.fillStyle = color
  context.font = (fontWeight || 400) + ' ' + fontPixels * pixelDensity + 'px ' + (fontFamily || 'sans-serif')
  context.textAlign = 'center'
  context.textBaseline = 'alphabetic'
  context.fillText(character, sideInDots / 2, fontPixels * BASELINE * pixelDensity)
}

export function createPictureKeys(containerElement, onCharacterPressed) {
  const keysByName = new Map()

  function paintKeys() {
    const { randomizeKeyNames } = getSecureKeyboardSettings()
    for (const oneKey of keysByName.values()) {
      oneKey.keyButton.setAttribute('aria-label', randomizeKeyNames ? LABEL_OF_EVERY_KEY : describeCharacter(oneKey.character))
      paintKey(oneKey)
    }
  }

  // One listener for all keys: a tap only says the name of the tapped one.
  function pressTappedKey(clickEvent) {
    const keyButton = clickEvent.target.closest('[data-key-name]')
    const pressedKey = keyButton && keysByName.get(keyButton.dataset.keyName)
    if (pressedKey) onCharacterPressed(pressedKey.character)
  }
  containerElement.addEventListener('click', pressTappedKey)
  const stopRepainting = repaintKeysWhenLooksChange(containerElement, paintKeys)

  return {
    buildKey(character, className) {
      const keyButton = containerElement.ownerDocument.createElement('button')
      keyButton.type = 'button'
      keyButton.className = className
      keyButton.dataset.keyName = generateRandomName()
      const canvasElement = containerElement.ownerDocument.createElement('canvas')
      canvasElement.className = 'secure-key-picture'
      keyButton.appendChild(canvasElement)
      keysByName.set(keyButton.dataset.keyName, { keyButton, canvasElement, character })
      return keyButton
    },
    paintKeys,
    changeCharacters(changeCharacter) {
      const changedKeys = [...keysByName.values()]
      keysByName.clear()
      changedKeys.forEach((oneKey, keyIndex) => {
        oneKey.keyButton.dataset.keyName = generateRandomName()
        keysByName.set(oneKey.keyButton.dataset.keyName, { ...oneKey, character: changeCharacter(oneKey.character, keyIndex) })
      })
      paintKeys()
    },
    forgetKeys() { keysByName.clear() },
    destroy() {
      stopRepainting()
      containerElement.removeEventListener('click', pressTappedKey)
      keysByName.clear()
    }
  }
}
