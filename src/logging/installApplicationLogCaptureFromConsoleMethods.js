import { appendApplicationLogEntry } from './applicationLogEntryStoreState.js'

const consoleMethodNamesToWrap = ['error', 'warn', 'log', 'info']

export function installApplicationLogCaptureFromConsoleMethods(consoleObjectReference) {
  const consoleObjectToWrap = consoleObjectReference || (typeof console !== 'undefined' ? console : null)
  if (!consoleObjectToWrap) {
    return function uninstallNoOpBecauseNoConsoleAvailable() {}
  }
  const originalMethodReferencesByName = {}
  for (const methodName of consoleMethodNamesToWrap) {
    const originalMethodReference = consoleObjectToWrap[methodName]
    originalMethodReferencesByName[methodName] = originalMethodReference
    consoleObjectToWrap[methodName] = function wrappedConsoleMethodForApplicationLogCapture() {
      const passedArguments = Array.from(arguments)
      const firstArgumentAsMessage = passedArguments.length > 0 ? String(passedArguments[0]) : ''
      const remainingArgumentsAfterFirst = passedArguments.slice(1)
      try {
        appendApplicationLogEntry(methodName, firstArgumentAsMessage, remainingArgumentsAfterFirst)
      } catch (appendError) {
        // If appending fails, never break the originating console call.
      }
      if (typeof originalMethodReference === 'function') {
        return originalMethodReference.apply(consoleObjectToWrap, passedArguments)
      }
      return undefined
    }
  }
  return function uninstallApplicationLogCaptureFromConsoleMethods() {
    for (const methodName of consoleMethodNamesToWrap) {
      consoleObjectToWrap[methodName] = originalMethodReferencesByName[methodName]
    }
  }
}
