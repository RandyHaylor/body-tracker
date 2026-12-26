export function createDefaultDeviceSpecificUserSettings() {
  return {
    googleDriveSyncEnabled: false,
    googleDriveFileImportAccessToken: null,
    googleDriveAutoSyncAccessToken: null,
    googleDriveSyncCurrentFileName: null,
    lastLocalFileExportTimestamp: null,
    lastCsvExportTimestamp: null,
    lastGoogleDriveExportTimestamp: null,
    newUserVisitedHome: false
  };
}
