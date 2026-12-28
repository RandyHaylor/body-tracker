// Port of v1 clearAccessToken(context) from
// src/persistence/googleDriveConnectionManager.ts. Clears the persisted
// access token field for the given context. The two contexts are
// 'importingNewUser' and 'enablingDriveSync'. If no device settings have
// been written yet, this is a no-op.

import { getDeviceSpecificUserSettings } from '../persistence/getDeviceSpecificUserSettings.js';
import { saveDeviceSpecificUserSettings } from '../persistence/saveDeviceSpecificUserSettings.js';
import { logStep } from '../logging/logStep.js';

export async function clearStoredGoogleDriveAccessTokenForContext(context) {
  const settings = await getDeviceSpecificUserSettings();
  if (!settings) return;
  if (context === 'importingNewUser') {
    settings.googleDriveFileImportAccessToken = null;
    settings.googleDriveFileImportAccessTokenRunsOutAt = null;
  } else if (context === 'enablingDriveSync') {
    settings.googleDriveAutoSyncAccessToken = null;
    settings.googleDriveAutoSyncAccessTokenRunsOutAt = null;
  }
  await saveDeviceSpecificUserSettings(settings);
  logStep('The access Google gave was deleted', { 'for': context });
}
