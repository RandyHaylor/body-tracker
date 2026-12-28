// Turns Drive sync off and deletes the stored access token, so nothing more is
// uploaded. Mirrors v1 googleDriveConnectionManager.disableGoogleDriveSync.
// Backups already on Drive are left alone.

import { getDeviceSpecificUserSettings } from './getDeviceSpecificUserSettings.js'
import { saveDeviceSpecificUserSettings } from './saveDeviceSpecificUserSettings.js'
import { logStep } from '../logging/logStep.js'

export async function disableGoogleDriveSync() {
  const deviceSettings = await getDeviceSpecificUserSettings()
  if (!deviceSettings) return
  await saveDeviceSpecificUserSettings({
    ...deviceSettings,
    googleDriveSyncEnabled: false,
    googleDriveAutoSyncAccessToken: null,
    googleDriveAutoSyncAccessTokenRunsOutAt: null
  })
  logStep('Google Drive sync is off')
}
