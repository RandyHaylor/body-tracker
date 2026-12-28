// AUTHORIZED: This module deliberately exports four functions instead of one
// per file. The four functions all manipulate a single tiny piece of module
// state -- the active secure field reference plus its subscribers list -- and
// splitting them across four files would force the state itself to be
// exported and mutated externally, which would break the encapsulation that
// gives v1's `selectedSecureField` shallowRef its safety. Treating the
// registry as one coherent state cell is the simplest faithful port.

import { logProblem } from '../logging/logProblem.js'

let activeSecureFieldRegistration = null
const activeFieldChangeSubscribers = new Set()

function notifyAllActiveFieldChangeSubscribers() {
  for (const subscriberCallback of activeFieldChangeSubscribers) {
    try {
      subscriberCallback(activeSecureFieldRegistration)
    } catch (subscriberError) {
      // Swallow subscriber errors so one bad subscriber cannot break the rest.
      // eslint-disable-next-line no-console
      logProblem('Something failed when the active field changed', subscriberError)
    }
  }
}

export function setActiveSecureFieldRegistration(fieldRegistration) {
  if (activeSecureFieldRegistration === fieldRegistration) return
  activeSecureFieldRegistration = fieldRegistration
  notifyAllActiveFieldChangeSubscribers()
}

export function clearActiveSecureFieldRegistration() {
  if (activeSecureFieldRegistration === null) return
  activeSecureFieldRegistration = null
  notifyAllActiveFieldChangeSubscribers()
}

export function getActiveSecureFieldRegistration() {
  return activeSecureFieldRegistration
}

export function subscribeToActiveSecureFieldChanges(callback) {
  activeFieldChangeSubscribers.add(callback)
  return function unsubscribeFromActiveSecureFieldChanges() {
    activeFieldChangeSubscribers.delete(callback)
  }
}

// Test-only reset hook. Not exported as part of the runtime contract.
export function __resetSecureInputActiveFieldRegistryForTests() {
  activeSecureFieldRegistration = null
  activeFieldChangeSubscribers.clear()
}
