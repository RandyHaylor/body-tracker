// Pre-upload safety check ported from v1
// migrane-tracker_t_stitch/src/persistence/googleDriveConnectionManager.ts:230-265
// (checkAndMergeNewerGoogleDriveBackup).
//
// Purpose: prevent the local upload from clobbering a newer Drive backup
// (data-loss safeguard). Called by uploadEncryptedUserDataIfCriteriaMet
// BEFORE the upload step.
//
// Steps:
//   1. Read the current Drive filename pointer from device settings. If
//      missing, there is nothing to compare against -> no newer file.
//   2. List Drive files in the body-tracker folder.
//   3. findNewerGoogleDriveBackupFilenameThanCurrent compares the most
//      recently modified Drive file's modifiedTime against the timestamp
//      embedded in the current filename. Returns null if local is newer
//      or equal.
//   4. If a newer file IS found, download it, parse the JSON envelope,
//      and try to decrypt with the current SESSION passcode.
//   5. If decryption succeeds: merge incoming UserData into local UserData
//      via buildMergeReportFromUserDataMergeOperation, save merged data
//      back under the session passcode, and update
//      googleDriveSyncCurrentFileName to point at the newer file.
//      Returns { status: 'merged', fileName }. options.onNewerBackupMerged(report)
//      is awaited before any other save can run, so the caller can refresh
//      its in-memory copy.
//   6. If decryption fails: leave local data untouched and return
//      { status: 'passcode_mismatch', fileName }. The caller is expected
//      to bail out of the upload. (Strict v1 parity: the user-facing
//      warning lives at the UI layer and is currently not surfaced from
//      this facade; a future caller can show it. v2 stash flow is NOT
//      auto-triggered here -- that pathway only fires for explicit file
//      imports.)
//
// On any unexpected error (network failure, malformed JSON, etc.) we
// return { status: 'no_newer_file' } so the upload proceeds normally,
// matching v1 fail-open behavior in this method.

import { getDeviceSpecificUserSettings } from './getDeviceSpecificUserSettings.js'
import { saveDeviceSpecificUserSettings } from './saveDeviceSpecificUserSettings.js'
import { getEncryptedUserDataSessionPasscode } from './getEncryptedUserDataSessionPasscode.js'
import { loadDecryptedUserDataFromIndexedDbWithPasscode } from './loadDecryptedUserDataFromIndexedDbWithPasscode.js'
import { saveDecryptedUserDataToIndexedDbWithPasscode } from './saveDecryptedUserDataToIndexedDbWithPasscode.js'
import { runUserDataStorageTaskExclusively } from './runUserDataStorageTaskExclusively.js'
import { buildMergeReportFromUserDataMergeOperation } from './buildMergeReportFromUserDataMergeOperation.js'
import { listAllBodyTrackerDataFilesInGoogleDriveFolder } from '../googleDrive/listAllBodyTrackerDataFilesInGoogleDriveFolder.js'
import { findNewerGoogleDriveBackupFilenameThanCurrent } from '../googleDrive/findNewerGoogleDriveBackupFilenameThanCurrent.js'
import { downloadGoogleDriveFileContentByFileId } from '../googleDrive/downloadGoogleDriveFileContentByFileId.js'
import { deriveAesGcmKeyFromUserPasscodeAndSalt } from '../encryption/deriveAesGcmKeyFromUserPasscodeAndSalt.js'
import { decryptUserDataCiphertextWithDerivedAesGcmKey } from '../encryption/decryptUserDataCiphertextWithDerivedAesGcmKey.js'

export async function detectAndIfPossibleMergeNewerGoogleDriveBackupBeforeUpload(options = {}) {
  const deviceSettings = await getDeviceSpecificUserSettings()
  if (!deviceSettings) return { status: 'no_newer_file' }
  const currentDriveFileName = deviceSettings.googleDriveSyncCurrentFileName
  const accessToken = deviceSettings.googleDriveAutoSyncAccessToken
  if (!currentDriveFileName || !accessToken) {
    return { status: 'no_newer_file' }
  }

  let driveFileList
  try {
    driveFileList = await listAllBodyTrackerDataFilesInGoogleDriveFolder(accessToken)
  } catch (driveListError) {
    void driveListError
    return { status: 'no_newer_file' }
  }

  const newerDriveFile = findNewerGoogleDriveBackupFilenameThanCurrent(
    currentDriveFileName,
    driveFileList
  )
  if (!newerDriveFile) return { status: 'no_newer_file' }

  let downloadedFileText
  try {
    downloadedFileText = await downloadGoogleDriveFileContentByFileId(
      accessToken,
      newerDriveFile.id
    )
  } catch (downloadError) {
    void downloadError
    return { status: 'no_newer_file' }
  }

  let parsedDriveJsonEnvelope
  try {
    parsedDriveJsonEnvelope = JSON.parse(downloadedFileText)
  } catch (parseError) {
    void parseError
    return { status: 'passcode_mismatch', fileName: newerDriveFile.name }
  }

  const sessionPasscode = getEncryptedUserDataSessionPasscode()
  if (!sessionPasscode) {
    return { status: 'passcode_mismatch', fileName: newerDriveFile.name }
  }

  let decryptedIncomingPlaintext
  try {
    const incomingSalt = new Uint8Array(parsedDriveJsonEnvelope.salt)
    const incomingIv = new Uint8Array(parsedDriveJsonEnvelope.iv)
    const incomingCiphertext = new Uint8Array(parsedDriveJsonEnvelope.ciphertext)
    const derivedAesGcmKey = await deriveAesGcmKeyFromUserPasscodeAndSalt(
      sessionPasscode,
      incomingSalt
    )
    decryptedIncomingPlaintext = await decryptUserDataCiphertextWithDerivedAesGcmKey(
      { iv: incomingIv, ciphertext: incomingCiphertext },
      derivedAesGcmKey
    )
  } catch (decryptError) {
    void decryptError
    return { status: 'passcode_mismatch', fileName: newerDriveFile.name }
  }

  let incomingUserData
  try {
    incomingUserData = JSON.parse(decryptedIncomingPlaintext)
  } catch (parsePlaintextError) {
    void parsePlaintextError
    return { status: 'passcode_mismatch', fileName: newerDriveFile.name }
  }

  // Exclusive, so a save made meanwhile is neither lost nor overwritten.
  const mergeWasSaved = await runUserDataStorageTaskExclusively(async function mergeIntoStoredUserData() {
    const existingLocalUserData = await loadDecryptedUserDataFromIndexedDbWithPasscode(sessionPasscode)
    // Local data was deleted while downloading: do not bring any back.
    if (!existingLocalUserData) return false
    const { mergedData, report } = buildMergeReportFromUserDataMergeOperation(existingLocalUserData, incomingUserData)
    await saveDecryptedUserDataToIndexedDbWithPasscode(mergedData, sessionPasscode)
    if (options.onNewerBackupMerged) await options.onNewerBackupMerged(report)
    return true
  })
  if (!mergeWasSaved) return { status: 'no_newer_file' }

  // Re-read: settings may have changed during the download.
  const latestDeviceSettings = await getDeviceSpecificUserSettings()
  if (latestDeviceSettings) {
    await saveDeviceSpecificUserSettings({ ...latestDeviceSettings, googleDriveSyncCurrentFileName: newerDriveFile.name })
  }

  return { status: 'merged', fileName: newerDriveFile.name }
}
