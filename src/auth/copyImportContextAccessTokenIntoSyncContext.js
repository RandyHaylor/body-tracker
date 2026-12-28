// Port of v1 copyAccessToken(ImportingNewUser, EnablingDriveSync) from
// src/persistence/googleDriveConnectionManager.ts. After a successful
// import flow, the user may opt to enable ongoing sync without
// re-authenticating. This lifts the import-context token into the
// sync-context slot. Per v1, the source token is NOT cleared.

import { getDeviceSpecificUserSettings } from '../persistence/getDeviceSpecificUserSettings.js';
import { saveDeviceSpecificUserSettings } from '../persistence/saveDeviceSpecificUserSettings.js';
import { logStep } from '../logging/logStep.js';

export async function copyImportContextAccessTokenIntoSyncContext() {
  const settings = await getDeviceSpecificUserSettings();
  if (!settings) return;
  settings.googleDriveAutoSyncAccessToken = settings.googleDriveFileImportAccessToken;
  settings.googleDriveAutoSyncAccessTokenRunsOutAt = settings.googleDriveFileImportAccessTokenRunsOutAt;
  await saveDeviceSpecificUserSettings(settings);
  logStep('The access Google gave for the import is used for sync too');
}
