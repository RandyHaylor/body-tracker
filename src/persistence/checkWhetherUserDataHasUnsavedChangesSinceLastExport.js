import { getDeviceSpecificUserSettings } from './getDeviceSpecificUserSettings.js';

function isUnsavedAgainst(lastChangedTimestamp, exportTimestamp) {
  if (!exportTimestamp) {
    return true;
  }
  return new Date(lastChangedTimestamp).getTime() > new Date(exportTimestamp).getTime();
}

export async function checkWhetherUserDataHasUnsavedChangesSinceLastExport(userData) {
  const allFalse = {
    hasUnsavedChanges: false,
    hasUnsavedChangesForLocalFileExport: false,
    hasUnsavedChangesForCsvExport: false,
    hasUnsavedChangesForGoogleDriveExport: false
  };

  if (!userData || !userData.lastChangedTimestamp) {
    return allFalse;
  }

  const lastChangedTimestamp = userData.lastChangedTimestamp;
  const deviceSettings = await getDeviceSpecificUserSettings();

  if (!deviceSettings) {
    return {
      hasUnsavedChanges: true,
      hasUnsavedChangesForLocalFileExport: true,
      hasUnsavedChangesForCsvExport: true,
      hasUnsavedChangesForGoogleDriveExport: true
    };
  }

  const hasUnsavedChangesForLocalFileExport = isUnsavedAgainst(
    lastChangedTimestamp,
    deviceSettings.lastLocalFileExportTimestamp
  );
  const hasUnsavedChangesForCsvExport = isUnsavedAgainst(
    lastChangedTimestamp,
    deviceSettings.lastCsvExportTimestamp
  );
  const hasUnsavedChangesForGoogleDriveExport = isUnsavedAgainst(
    lastChangedTimestamp,
    deviceSettings.lastGoogleDriveExportTimestamp
  );

  const hasUnsavedChanges =
    hasUnsavedChangesForLocalFileExport &&
    hasUnsavedChangesForCsvExport &&
    hasUnsavedChangesForGoogleDriveExport;

  return {
    hasUnsavedChanges,
    hasUnsavedChangesForLocalFileExport,
    hasUnsavedChangesForCsvExport,
    hasUnsavedChangesForGoogleDriveExport
  };
}
