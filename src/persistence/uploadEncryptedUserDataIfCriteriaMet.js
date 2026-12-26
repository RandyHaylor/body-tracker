// Uploads the locally stored encrypted user data to Google Drive when sync is
// on and there is something new. Mirrors v1 googleDriveConnectionManager
// `uploadEncryptedUserDataIfCriteriaMet`, except that it returns an explicit
// status, and uploads the combined data after merging a newer backup.
//
// Returns { status, fileName? }:
//   'uploaded'          fileName is the new Drive file
//   'already_backed_up' no changes since the last upload
//   'sync_off'          sync is disabled
//   'sign_in_needed'    sync is on but no access token is stored
//   'passcode_mismatch' a newer Drive backup has another passcode; the user
//                       must resolve that before uploads resume
//   'nothing_stored'    no local data
// Throws when the upload itself fails.
//
// options:
//   uploadEvenIfAlreadyBackedUp  for turning sync on, maybe with a different
//                                Google account that has no copy yet
//   onNewerBackupMerged          awaited after a newer Drive backup was merged
//                                into storage, before the upload

import { checkWhetherUserDataHasUnsavedChangesSinceLastExport } from './checkWhetherUserDataHasUnsavedChangesSinceLastExport.js'
import { getDeviceSpecificUserSettings } from './getDeviceSpecificUserSettings.js'
import { saveDeviceSpecificUserSettings } from './saveDeviceSpecificUserSettings.js'
import { getValueByKeyFromIndexedDbKeyValueStore } from '../indexedDbKeyValueStore/getValueByKeyFromIndexedDbKeyValueStore.js'
import { uploadEncryptedUserDataBlobToGoogleDriveFolder } from '../googleDrive/uploadEncryptedUserDataBlobToGoogleDriveFolder.js'
import { serializeEncryptedUserDataForGoogleDriveJsonBlob } from '../googleDrive/serializeEncryptedUserDataForGoogleDriveJsonBlob.js'
import { buildEncryptedUserDataBackupFileName } from '../googleDrive/buildEncryptedUserDataBackupFileName.js'
import { detectAndIfPossibleMergeNewerGoogleDriveBackupBeforeUpload } from './detectAndIfPossibleMergeNewerGoogleDriveBackupBeforeUpload.js'

const ENCRYPTED_USER_DATA_INDEXED_DB_KEY = 'user-data-encrypted'

function convertArrayBufferToPlainNumberArray(maybeArrayBuffer) {
  if (!maybeArrayBuffer) return []
  if (maybeArrayBuffer instanceof ArrayBuffer) {
    return Array.from(new Uint8Array(maybeArrayBuffer))
  }
  if (ArrayBuffer.isView(maybeArrayBuffer)) {
    return Array.from(new Uint8Array(maybeArrayBuffer.buffer))
  }
  if (Array.isArray(maybeArrayBuffer)) return maybeArrayBuffer
  return []
}

export async function uploadEncryptedUserDataIfCriteriaMet(userData, options = {}) {
  const deviceSettings = await getDeviceSpecificUserSettings()
  if (!deviceSettings || !deviceSettings.googleDriveSyncEnabled) return { status: 'sync_off' }
  const accessToken = deviceSettings.googleDriveAutoSyncAccessToken
  if (!accessToken) return { status: 'sign_in_needed' }

  if (!options.uploadEvenIfAlreadyBackedUp) {
    const unsavedChangesReport = await checkWhetherUserDataHasUnsavedChangesSinceLastExport(userData)
    if (!unsavedChangesReport.hasUnsavedChangesForGoogleDriveExport) return { status: 'already_backed_up' }
  }

  // v1 skipped the upload after a merge; here the combined data goes up too.
  const newerFileCheckResult = await detectAndIfPossibleMergeNewerGoogleDriveBackupBeforeUpload(options)
  if (newerFileCheckResult.status === 'passcode_mismatch') return { status: 'passcode_mismatch' }

  // Taken before reading, so a save made during the upload still counts as
  // not backed up.
  const exportTimestamp = new Date().toISOString()
  const storedRecord = await getValueByKeyFromIndexedDbKeyValueStore(ENCRYPTED_USER_DATA_INDEXED_DB_KEY)
  if (!storedRecord) return { status: 'nothing_stored' }

  const jsonFriendlyEncryptedRecord = {
    salt: convertArrayBufferToPlainNumberArray(storedRecord.salt),
    iv: convertArrayBufferToPlainNumberArray(storedRecord.iv),
    ciphertext: convertArrayBufferToPlainNumberArray(storedRecord.ciphertext),
    version: storedRecord.version
  }
  const fileBlob = serializeEncryptedUserDataForGoogleDriveJsonBlob(jsonFriendlyEncryptedRecord)
  const fileName = buildEncryptedUserDataBackupFileName()

  await uploadEncryptedUserDataBlobToGoogleDriveFolder(accessToken, fileName, fileBlob)

  // Re-read: sync may have been turned off, or settings deleted, meanwhile.
  const latestDeviceSettings = await getDeviceSpecificUserSettings()
  if (latestDeviceSettings) {
    await saveDeviceSpecificUserSettings({
      ...latestDeviceSettings,
      lastGoogleDriveExportTimestamp: exportTimestamp,
      googleDriveSyncCurrentFileName: fileName
    })
  }

  return { status: 'uploaded', fileName }
}
