// Loads zxcvbn-ts from this app's own files, only once a passcode is to be
// created, and gives the function of createPasscodeProblemFinder.js. Nothing is
// sent anywhere. Rejects when a file can't be loaded; calling it again then
// tries again.

import { createPasscodeProblemFinder } from './createPasscodeProblemFinder.js'

// Plain scripts, no modules: each adds its part to globalThis.zxcvbnts.
const LIBRARY_PARTS = [
  ['core', new URL('../../third_party/zxcvbn-ts/core.js', import.meta.url).href],
  ['language-common', new URL('../../third_party/zxcvbn-ts/language-common.js', import.meta.url).href]
]

const checkWhetherPartIsLoaded = (partName) => Boolean(globalThis.zxcvbnts?.[partName])

function loadLibraryPart([partName, fileAddress]) {
  if (checkWhetherPartIsLoaded(partName)) return Promise.resolve()
  return new Promise((resolve, reject) => {
    const scriptElement = document.createElement('script')
    scriptElement.src = fileAddress
    function finishLoading() {
      scriptElement.remove()
      if (checkWhetherPartIsLoaded(partName)) resolve()
      else reject(new Error('A file of the passcode check could not be loaded'))
    }
    scriptElement.addEventListener('load', finishLoading)
    scriptElement.addEventListener('error', finishLoading)
    document.head.appendChild(scriptElement)
  })
}

export async function loadPasscodeProblemFinder() {
  await Promise.all(LIBRARY_PARTS.map(loadLibraryPart))
  return createPasscodeProblemFinder(globalThis.zxcvbnts)
}
