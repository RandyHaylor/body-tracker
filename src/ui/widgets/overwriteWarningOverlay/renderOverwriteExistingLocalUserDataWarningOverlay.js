// Mounts the v1 "Warning: A local user profile was found already" overlay
// using renderConfirmationOverlay. Verbatim message text from
// migrane-tracker_t_stitch/src/App.vue:1198.
//
// Used by IntroScreen and LoginScreen destructive paths (New Local User,
// Import from Encrypted File, Import from Google Drive) when local data
// exists. On confirm: caller transitions to deleteLocalFiles with a
// postDeletionContext so the post-wipe path resumes the user's intent.
// On cancel: caller stays on the current screen.

import { renderConfirmationOverlay } from '../confirmationOverlay/renderConfirmationOverlay.js'

export const OVERWRITE_EXISTING_LOCAL_USER_DATA_WARNING_MESSAGE_TEXT = "Warning: A local user profile was found already. To continue you must delete the local data, which will be lost if it wasn't exported. If the local data is yours, click cancel and log in with your existing passcode. You can enable Google Drive sync or manually export your data from the home screen menu."

export function renderOverwriteExistingLocalUserDataWarningOverlay(rootElement, eventCallbacks) {
  return renderConfirmationOverlay(
    rootElement,
    {
      message: OVERWRITE_EXISTING_LOCAL_USER_DATA_WARNING_MESSAGE_TEXT,
      positive: false
    },
    {
      onConfirmed() {
        if (eventCallbacks && typeof eventCallbacks.onUserAcknowledgedDataLossAndConfirmedDeletion === 'function') {
          eventCallbacks.onUserAcknowledgedDataLossAndConfirmedDeletion()
        }
      },
      onCancelled() {
        if (eventCallbacks && typeof eventCallbacks.onUserCancelledDestructiveAction === 'function') {
          eventCallbacks.onUserCancelledDestructiveAction()
        }
      }
    }
  )
}
