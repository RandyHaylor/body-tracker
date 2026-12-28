// Port of v1 signIn(GoogleDriveContext.ImportingNewUser) from
// src/persistence/googleDriveConnectionManager.ts. Splits the unified v1
// signIn into a context-specific module: this one persists the resulting
// access token under googleDriveFileImportAccessToken.
//
// NOTE: depends on src/persistence/saveDeviceSpecificUserSettings.js
// (ported by another agent). Tests mock that module and the read/default
// helpers via vi.mock so this suite does not depend on the persistence
// layer's internals; once that agent's impl lands the wiring is real.

import {
  GOOGLE_OAUTH_CLIENT_ID,
  GOOGLE_OAUTH_DRIVE_FILE_SCOPE
} from './googleOAuthClientConfiguration.js';
import { readAccessRunsOutTime } from './readAccessRunsOutTime.js';
import { readGoogleSignInProblem } from './readGoogleSignInProblem.js';
import { saveDeviceSpecificUserSettings } from '../persistence/saveDeviceSpecificUserSettings.js';
import { getDeviceSpecificUserSettings } from '../persistence/getDeviceSpecificUserSettings.js';
import { createDefaultDeviceSpecificUserSettings } from '../persistence/createDefaultDeviceSpecificUserSettings.js';
import { logStep } from '../logging/logStep.js';

// Google's script must be loaded (see loadGoogleSignInScript). Resolves to
// whether the user signed in; rejects with popupIsBlocked when the browser
// blocked the sign-in window.
export function signInWithGoogleForImportingNewUserContext() {
  return new Promise((resolve, reject) => {
    const tokenClient = globalThis.google.accounts.oauth2.initTokenClient({
      client_id: GOOGLE_OAUTH_CLIENT_ID,
      scope: GOOGLE_OAUTH_DRIVE_FILE_SCOPE,
      error_callback(errorResponse) {
        const { popupIsBlocked } = readGoogleSignInProblem(errorResponse);
        logStep('Google’s sign-in window ended without a sign-in', { 'reason': errorResponse?.type });
        if (popupIsBlocked) reject(Object.assign(new Error('The browser blocked the sign-in window'), { popupIsBlocked }));
        else resolve(false);
      },
      callback: async (tokenResponse) => {
        logStep('Google’s sign-in window answered', { 'access given': Boolean(tokenResponse && tokenResponse.access_token) });
        if (tokenResponse && tokenResponse.access_token) {
          const existing = await getDeviceSpecificUserSettings();
          const settings = existing || createDefaultDeviceSpecificUserSettings();
          settings.googleDriveFileImportAccessToken = tokenResponse.access_token;
          settings.googleDriveFileImportAccessTokenRunsOutAt = readAccessRunsOutTime(tokenResponse);
          await saveDeviceSpecificUserSettings(settings);
          resolve(true);
        } else {
          resolve(false);
        }
      }
    });
    logStep('Opening Google’s sign-in window', { 'for': 'importingNewUser' });
    tokenClient.requestAccessToken();
  });
}
