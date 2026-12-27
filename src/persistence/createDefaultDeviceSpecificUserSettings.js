import appOptions from '../options/appOptions.json' with { type: 'json' }

export function createDefaultDeviceSpecificUserSettings() {
  return {
    googleDriveSyncEnabled: false,
    googleDriveFileImportAccessToken: null,
    googleDriveAutoSyncAccessToken: null,
    googleDriveSyncCurrentFileName: null,
    lastLocalFileExportTimestamp: null,
    lastCsvExportTimestamp: null,
    lastGoogleDriveExportTimestamp: null,
    newUserVisitedHome: false,
    randomizeKeyNames: true,
    secureKeyboardEnabled: true,
    lockAfterMinutes: appOptions.lockAfterMinutes.standard,
    temperatureUnit: appOptions.temperatureUnit.standard,
    colorMode: appOptions.colorMode.standard,
    colorPaletteId: appOptions.colorPalettes[0].id,
    customColors: null
  };
}
