// What Google's error_callback says, as { popupIsBlocked }: whether the browser
// did not let the sign-in window open. It opens only shortly after a tap.
// Other types: popup_closed, unknown.

export function readGoogleSignInProblem(errorResponse) {
  return { popupIsBlocked: Boolean(errorResponse) && errorResponse.type === 'popup_failed_to_open' }
}
