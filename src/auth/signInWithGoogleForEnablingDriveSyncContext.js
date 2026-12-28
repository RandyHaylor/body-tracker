// Port of v1 signIn(GoogleDriveContext.EnablingDriveSync, true) from
// src/persistence/googleDriveConnectionManager.ts. Persists the access
// token under googleDriveAutoSyncAccessToken and forces
// prompt:'select_account' so users binding a device to ongoing sync
// must explicitly pick the Google account (privacy stance documented
// in docs/auth/scopes-and-client-id.md section 3).
// isSigningInAgain: sync is already on and only the token ran out. An empty
// prompt asks only what Google needs to ask.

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
export function signInWithGoogleForEnablingDriveSyncContext({ isSigningInAgain = false } = {}) {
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
          try {
            const existing = await getDeviceSpecificUserSettings();
            // Deleted while Google's window was open: nothing to sign in for.
            if (isSigningInAgain && !existing) {
              resolve(false);
              return;
            }
            const settings = existing || createDefaultDeviceSpecificUserSettings();
            settings.googleDriveAutoSyncAccessToken = tokenResponse.access_token;
            settings.googleDriveAutoSyncAccessTokenRunsOutAt = readAccessRunsOutTime(tokenResponse);
            await saveDeviceSpecificUserSettings(settings);
            resolve(true);
          } catch (storageError) {
            reject(storageError);
          }
        } else {
          resolve(false);
        }
      }
    });
    logStep('Opening Google’s sign-in window', { 'for': 'enablingDriveSync' });
    tokenClient.requestAccessToken({ prompt: isSigningInAgain ? '' : 'select_account' });
  });
}
