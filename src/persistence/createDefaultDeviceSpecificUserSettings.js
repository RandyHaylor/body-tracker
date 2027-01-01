import appOptions from '../options/appOptions.json' with { type: 'json' }

export function createDefaultDeviceSpecificUserSettings() {
  return {
    googleDriveSyncEnabled: false,
    googleDriveReconnectsAutomatically: true,
    googleDriveFileImportAccessToken: null,
    googleDriveFileImportAccessTokenRunsOutAt: null,
    googleDriveAutoSyncAccessToken: null,
    googleDriveAutoSyncAccessTokenRunsOutAt: null,
    lastLocalFileExportTimestamp: null,
    lastCsvExportTimestamp: null,
    lastGoogleDriveExportTimestamp: null,
    newUserVisitedHome: false,
    randomizeKeyNames: true,
    secureKeyboardEnabled: true,
    lockAfterMinutes: appOptions.lockAfterMinutes.standard,
    temperatureUnit: appOptions.temperatureUnit.standard,
    appStyleId: appOptions.appStyles[0].id,
    colorMode: appOptions.colorMode.standard,
    colorPaletteId: appOptions.colorPalettes[0].id,
    customColors: null,
    debugBarIsShown: false
  };
}
