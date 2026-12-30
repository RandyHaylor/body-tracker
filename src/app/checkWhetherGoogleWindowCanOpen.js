// Google's window can open only with a connection, once its script is there, and shortly
// after a tap.

export function checkWhetherGoogleWindowCanOpen() {
  return Boolean(globalThis.google?.accounts?.oauth2) && navigator.onLine !== false && navigator.userActivation?.isActive !== false
}
