// Port of v1 signIn(GoogleDriveContext.EnablingDriveSync, true) from
// src/persistence/googleDriveConnectionManager.ts. Persists the access
// token under googleDriveAutoSyncAccessToken and ALWAYS forces
// prompt:'select_account' so users binding a device to ongoing sync
// must explicitly pick the Google account (privacy stance documented
// in docs/auth/scopes-and-client-id.md section 3).

import {
  GOOGLE_OAUTH_CLIENT_ID,
  GOOGLE_OAUTH_DRIVE_FILE_SCOPE
} from './googleOAuthClientConfiguration.js';
import { readGoogleSignInProblem } from './readGoogleSignInProblem.js';
import { saveDeviceSpecificUserSettings } from '../persistence/saveDeviceSpecificUserSettings.js';
import { getDeviceSpecificUserSettings } from '../persistence/getDeviceSpecificUserSettings.js';
import { createDefaultDeviceSpecificUserSettings } from '../persistence/createDefaultDeviceSpecificUserSettings.js';

// Google's script must be loaded (see loadGoogleSignInScript). Resolves to
// whether the user signed in; rejects with popupIsBlocked when the browser
// blocked the sign-in window.
export function signInWithGoogleForEnablingDriveSyncContext() {
  return new Promise((resolve, reject) => {
    const tokenClient = globalThis.google.accounts.oauth2.initTokenClient({
      client_id: GOOGLE_OAUTH_CLIENT_ID,
      scope: GOOGLE_OAUTH_DRIVE_FILE_SCOPE,
      error_callback(errorResponse) {
        const { popupIsBlocked } = readGoogleSignInProblem(errorResponse);
        if (popupIsBlocked) reject(Object.assign(new Error('The browser blocked the sign-in window'), { popupIsBlocked }));
        else resolve(false);
      },
      callback: async (tokenResponse) => {
        if (tokenResponse && tokenResponse.access_token) {
          const existing = await getDeviceSpecificUserSettings();
          const settings = existing || createDefaultDeviceSpecificUserSettings();
          settings.googleDriveAutoSyncAccessToken = tokenResponse.access_token;
          await saveDeviceSpecificUserSettings(settings);
          resolve(true);
        } else {
          resolve(false);
        }
      }
    });
    tokenClient.requestAccessToken({ prompt: 'select_account' });
  });
}
