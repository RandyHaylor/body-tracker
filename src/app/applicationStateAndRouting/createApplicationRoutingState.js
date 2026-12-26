// Tiny pub/sub routing state. Holds the current screen name and notifies
// subscribers when `transitionToScreen(name, params)` is called. The router
// dispatches mounting; this module only tracks state and broadcasts.

export function createApplicationRoutingState() {
  let currentScreenName = null
  const screenTransitionSubscribers = new Set()

  function getCurrentScreenName() {
    return currentScreenName
  }

  function transitionToScreen(screenName, transitionParameters) {
    currentScreenName = screenName
    const parametersToBroadcast = transitionParameters || {}
    for (const subscriber of screenTransitionSubscribers) {
      subscriber(screenName, parametersToBroadcast)
    }
  }

  function subscribeToScreenTransitions(subscriber) {
    screenTransitionSubscribers.add(subscriber)
    return function unsubscribeFromScreenTransitions() {
      screenTransitionSubscribers.delete(subscriber)
    }
  }

  return {
    getCurrentScreenName: getCurrentScreenName,
    transitionToScreen: transitionToScreen,
    subscribeToScreenTransitions: subscribeToScreenTransitions
  }
}
