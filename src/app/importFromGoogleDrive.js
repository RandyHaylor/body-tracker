// "Import from Google Drive" at the first start, on a device without data: the active
// file, or, if there is none or more than one, a file that the user chooses. It is stored as it is;
// its passcode is asked for on the next screen.

import { copyImportContextAccessTokenIntoSyncContext } from '../auth/copyImportContextAccessTokenIntoSyncContext.js'
import { clearStoredGoogleDriveAccessTokenForContext } from '../auth/clearStoredGoogleDriveAccessTokenForContext.js'
import { findActiveDriveFiles } from '../deviceSwitching/findActiveDriveFiles.js'
import { listDriveBackups } from '../deviceSwitching/listDriveBackups.js'
import { readDataFileNameParts } from '../deviceSwitching/readDataFileNameParts.js'
import { readDayOfDriveFile } from '../deviceSwitching/readDayOfDriveFile.js'
import { downloadDriveFile } from '../googleDrive/downloadDriveFile.js'
import { completeDriveSyncState } from '../persistence/completeDriveSyncState.js'
import { DRIVE_SYNC_STATE_KEY } from '../persistence/driveSyncStateKey.js'
import { getDeviceSpecificUserSettings } from '../persistence/getDeviceSpecificUserSettings.js'
import { parseDataFileText } from '../persistence/parseDataFileText.js'
import { runUserDataStorageTaskExclusively } from '../persistence/runUserDataStorageTaskExclusively.js'
import { saveDeviceSpecificUserSettings } from '../persistence/saveDeviceSpecificUserSettings.js'
import { saveImportedEncryptedUserDataToIndexedDb } from '../persistence/saveImportedEncryptedUserDataToIndexedDb.js'
import { logProblem } from '../logging/logProblem.js'

const readAccessToken = async () => (await getDeviceSpecificUserSettings())?.googleDriveFileImportAccessToken

// 'stored', 'otherVersion', 'notADataFile' or 'failed'.
async function storeFile(driveFile, { isActive, syncIsWanted }) {
  const fileText = await downloadDriveFile(await readAccessToken(), driveFile)
  if (fileText === null) return 'failed'
  const parsedFile = parseDataFileText(fileText)
  if (parsedFile.kind !== 'dataFile') return parsedFile.kind
  const { record } = parsedFile
  const uploadTimestamp = parsedFile.uploadTimestamp ?? readDataFileNameParts(driveFile).uploadTimestamp
  const syncState = isActive ? {
    fileId: driveFile.id, uploadTimestamps: [uploadTimestamp], contentOnDrive: { uploadTimestamp, contentMark: driveFile.contentMark },
    recordOnDrive: record.iv, lastSyncTimestamp: new Date().toISOString()
  } : {}
  await runUserDataStorageTaskExclusively(() => saveImportedEncryptedUserDataToIndexedDb(record, [
    { key: DRIVE_SYNC_STATE_KEY, value: completeDriveSyncState(syncState) }
  ]))
  // What was just loaded is on Drive, so Home must not call it unsaved.
  if (isActive) await saveDeviceSpecificUserSettings({ ...await getDeviceSpecificUserSettings(), lastGoogleDriveExportTimestamp: new Date().toISOString() })
  if (syncIsWanted) {
    await copyImportContextAccessTokenIntoSyncContext()
    await saveDeviceSpecificUserSettings({ ...await getDeviceSpecificUserSettings(), googleDriveSyncEnabled: true })
  }
  await clearStoredGoogleDriveAccessTokenForContext('importingNewUser')
  return 'stored'
}

// screen: { showStatus, showBackups, syncIsWanted }, see renderConnectViaGoogleDriveScreen.js
export async function importFromGoogleDrive(screen, chosenBackup, onImported) {
  try {
    let driveFile = chosenBackup?.driveFile
    const accessToken = await readAccessToken()
    if (!driveFile) {
      const activeFiles = await findActiveDriveFiles(accessToken)
      if (activeFiles.length > 1) {
        screen.showBackups(activeFiles.map((oneFile) => ({ id: oneFile.id, kind: 'kept', calendarDate: readDayOfDriveFile(oneFile), driveFile: oneFile })), 'severalFiles')
        return
      }
      driveFile = activeFiles[0]
    }
    let result = 'noData'
    if (driveFile) {
      screen.showStatus('saving')
      result = await storeFile(driveFile, { isActive: driveFile.role === 'active', syncIsWanted: screen.syncIsWanted() })
      if (result === 'stored') {
        onImported()
        return
      }
    }
    // Without a file that can be used, the backups are left.
    if (!chosenBackup && ['noData', 'notADataFile'].includes(result)) {
      const backups = await listDriveBackups(accessToken)
      if (backups.length > 0) {
        screen.showBackups(backups)
        return
      }
    }
    screen.showStatus(result)
  } catch (importError) {
    logProblem('Importing from Google Drive failed', importError)
    screen.showStatus('failed')
  }
}
