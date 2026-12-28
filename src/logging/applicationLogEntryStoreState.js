// The log: what the app did, for finding out what went wrong. Only in memory, so
// it is gone when the app is closed or loaded again.
//
// AUTHORIZED: This module deliberately exports multiple functions instead of one
// per file: they share a single piece of state, like
// src/secureInput/secureInputActiveFieldRegistry.js.
//
// Nothing writes here but logStep.js and logProblem.js. They let only harmless
// things in; see README.md in this folder.
//
// The log opens on every screen, also while the app is locked or logged out. Then
// it shows only what was written since; the rest is back after unlocking.

const LARGEST_ENTRY_COUNT = 1000

let collectedApplicationLogEntries = []
let appIsUnlocked = false
const applicationLogChangeSubscribers = new Set()

function notifyAllApplicationLogChangeSubscribers() {
  for (const subscriberCallback of applicationLogChangeSubscribers) {
    try {
      subscriberCallback()
    } catch {
      // Not logged: that would call the same subscriber again.
    }
  }
}

// level: 'log' or 'error'
export function appendApplicationLogEntry(level, message) {
  collectedApplicationLogEntries.push({ timestampInMilliseconds: Date.now(), level, message, needsUnlockedApp: false })
  if (collectedApplicationLogEntries.length > LARGEST_ENTRY_COUNT) collectedApplicationLogEntries.shift()
  notifyAllApplicationLogChangeSubscribers()
}

export function getShownApplicationLogEntriesNewestFirst() {
  return collectedApplicationLogEntries.filter(({ needsUnlockedApp }) => appIsUnlocked || !needsUnlockedApp).reverse()
}

export function setWhetherAppIsUnlockedForLog(isUnlocked) {
  if (appIsUnlocked === isUnlocked) return
  appIsUnlocked = isUnlocked
  if (!isUnlocked) for (const oneEntry of collectedApplicationLogEntries) oneEntry.needsUnlockedApp = true
  notifyAllApplicationLogChangeSubscribers()
}

export function clearAllApplicationLogEntries() {
  collectedApplicationLogEntries = []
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
  collectedApplicationLogEntries = []
  appIsUnlocked = false
  applicationLogChangeSubscribers.clear()
}
