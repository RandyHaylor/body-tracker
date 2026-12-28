// Asks the user about a new version, if there is one. The app never updates
// without a yes (see public/service-worker.js). Called when the app opens; after
// "Not now" it asks again at the next opening.
//   reloadApp(): opens the app again, in the new version

import { renderAppUpdateQuestion } from '../ui/widgets/appUpdateQuestion/renderAppUpdateQuestion.js'
import { logStep } from '../logging/logStep.js'

function askServiceWorker(serviceWorker, message) {
  return new Promise((resolve) => {
    const { port1: answerPort, port2: workerPort } = new MessageChannel()
    answerPort.onmessage = (event) => {
      answerPort.close()
      resolve(event.data)
    }
    serviceWorker.postMessage(message, [workerPort])
  })
}

export async function offerAppUpdateWhenAvailable(rootElement, reloadApp) {
  // None on the first visit: that version was just loaded.
  const serviceWorker = navigator.serviceWorker && navigator.serviceWorker.controller
  if (!serviceWorker) return
  const { newVersion } = await askServiceWorker(serviceWorker, { request: 'checkForUpdate' })
  logStep('Looked for a new version of the app', { 'found': Boolean(newVersion) })
  if (!newVersion) return
  const removeQuestion = renderAppUpdateQuestion(rootElement, {
    async onUpdateRequested() {
      const { isInstalled } = await askServiceWorker(serviceWorker, { request: 'installUpdate', version: newVersion })
      logStep('Installing the new version', { 'worked': Boolean(isInstalled) })
      if (isInstalled) reloadApp()
      return isInstalled
    },
    onDeclined() {
      logStep('The new version was not wanted now')
      removeQuestion()
    }
  })
}
