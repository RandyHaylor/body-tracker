// AUTHORIZED: This module deliberately exports multiple functions instead of
// one per file. They all manipulate a single tiny piece of module state -- the
// in-memory application log entries array plus its subscribers list -- and
// splitting them across files would force the state itself to be exported and
// mutated externally, which would break encapsulation. State cell pattern,
// mirroring src/secureInput/secureInputActiveFieldRegistry.js.

const collectedApplicationLogEntries = []
const applicationLogChangeSubscribers = new Set()

function notifyAllApplicationLogChangeSubscribers() {
  for (const subscriberCallback of applicationLogChangeSubscribers) {
    try {
      subscriberCallback()
    } catch (subscriberError) {
      // Swallow subscriber errors so one bad subscriber cannot break the rest.
      // Use the original console reference if available to avoid recursion when
      // the console-capture installer is active.
      // eslint-disable-next-line no-console
      console.error('application-log subscriber threw:', subscriberError)
    }
  }
}

function formatArgumentsAsSingleString(argumentsArray) {
  if (!argumentsArray || argumentsArray.length === 0) return ''
  const stringifiedSegments = []
  for (const oneArgument of argumentsArray) {
    stringifiedSegments.push(String(oneArgument))
  }
  return stringifiedSegments.join(' ')
}

export function appendApplicationLogEntry(level, message, argumentsArray) {
  const newLogEntry = {
    timestampInMilliseconds: Date.now(),
    level: level,
    message: message,
    formattedArguments: formatArgumentsAsSingleString(argumentsArray)
  }
  collectedApplicationLogEntries.push(newLogEntry)
  notifyAllApplicationLogChangeSubscribers()
}

export function getAllApplicationLogEntriesNewestFirst() {
  const defensiveCopyNewestFirst = []
  for (let entryIndex = collectedApplicationLogEntries.length - 1; entryIndex >= 0; entryIndex--) {
    defensiveCopyNewestFirst.push(collectedApplicationLogEntries[entryIndex])
  }
  return defensiveCopyNewestFirst
}

export function clearAllApplicationLogEntries() {
  collectedApplicationLogEntries.length = 0
  notifyAllApplicationLogChangeSubscribers()
}

export function subscribeToApplicationLogEntryChanges(callback) {
  applicationLogChangeSubscribers.add(callback)
  return function unsubscribeFromApplicationLogEntryChanges() {
    applicationLogChangeSubscribers.delete(callback)
  }
}

// Test-only reset hook. Not part of the runtime contract.
export function __resetApplicationLogEntryStoreStateForTests() {
  collectedApplicationLogEntries.length = 0
  applicationLogChangeSubscribers.clear()
}
