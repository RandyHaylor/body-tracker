// Brings this device and the active file on Google Drive in step. Without a question if
// both hold the same data; otherwise nothing is merged or replaced before the user has
// answered. The data on this device is always stored first, so a problem here never
// costs a change. If the check does not work, nothing is saved on Drive.
//
//   options.onDataStored  gets the data with the changes from Drive, once it is stored
//                         on this device, awaited before any other save can start
// Returns { status, comparison? }:
//   'ok'                     in step
//   'sync_off', 'sign_in_needed', 'nothing_stored'
//   'question_waiting'       comparison: see compareWithActiveDriveFile.js, or
//                            { situation: 'missingFile' }
//   'file_of_other_version'  saved by another version of the app: it stays as it is
//   'failed'                 the file kept changing
// Throws a GoogleDriveProblem.

import { changeDriveFileDetails } from '../googleDrive/changeDriveFileDetails.js'
import { checkWhetherDriveFileIsWhole } from '../googleDrive/checkWhetherDriveFileIsWhole.js'
import { createDriveFile } from '../googleDrive/createDriveFile.js'
import { readDriveFile } from '../googleDrive/readDriveFile.js'
import { replaceDriveFileContent } from '../googleDrive/replaceDriveFileContent.js'
import { logStep } from '../logging/logStep.js'
import { getDeviceSpecificUserSettings } from '../persistence/getDeviceSpecificUserSettings.js'
import { getEncryptedUserDataSessionPasscode } from '../persistence/getEncryptedUserDataSessionPasscode.js'
import { changeDriveSyncState } from '../persistence/changeDriveSyncState.js'
import { readDriveSyncState } from '../persistence/readDriveSyncState.js'
import { writeDataFileText } from '../persistence/writeDataFileText.js'
import { compareWithActiveDriveFile } from './compareWithActiveDriveFile.js'
import { findActiveDriveFile } from './findActiveDriveFile.js'
import { keepCopyOnDrive } from './keepCopyOnDrive.js'
import { makeDailyBackupOnDrive } from './makeDailyBackupOnDrive.js'
import { mergeDriveDataIntoStoredData } from './mergeDriveDataIntoStoredData.js'
import { noteThatDriveHasRecord } from './noteThatDriveHasRecord.js'
import { readStoredRecord } from './readStoredRecord.js'

const MOST_TRIES = 5

// The stored record goes up as it is. Taken now, so that it holds the latest changes.
async function saveOnDrive(expectedRecord, sendContent) {
  const exportTimestamp = new Date().toISOString()
  const storedRecord = await readStoredRecord()
  if (storedRecord?.dataId !== expectedRecord.dataId || storedRecord.salt !== expectedRecord.salt) return null
  const contentText = writeDataFileText(storedRecord)
  const savedFile = await sendContent(contentText)
  if (!await checkWhetherDriveFileIsWhole(savedFile, new TextEncoder().encode(contentText))) {
    // It is this device's own save, so it can simply be made again.
    logStep('The data arrived damaged on Google Drive')
    await changeDriveSyncState({ fileId: savedFile.id, version: savedFile.version, dataIdOnDrive: storedRecord.dataId, recordOnDrive: null, replacementAgreed: null })
    return null
  }
  // If this device's data was replaced during the save, the agreement to replace the file
  // on Drive now is about the version that was just saved.
  const { replacementAgreed } = await readDriveSyncState()
  const isReplacedMeanwhile = Boolean(replacementAgreed) && (await readStoredRecord())?.dataId !== storedRecord.dataId
  await noteThatDriveHasRecord(storedRecord, {
    exportTimestamp, moreFields: {
      fileId: savedFile.id, version: savedFile.version,
      replacementAgreed: isReplacedMeanwhile ? { ...replacementAgreed, version: savedFile.version } : null
    }
  })
  logStep('This device and Google Drive are in step')
  return { status: 'ok' }
}

async function replaceIfUnchanged(accessToken, activeFile, storedRecord) {
  const latestFile = await readDriveFile(accessToken, activeFile.id)
  if (latestFile?.version !== activeFile.version) return null
  return saveOnDrive(storedRecord, (contentText) => replaceDriveFileContent(accessToken, activeFile.id, contentText))
}

// Null: something changed meanwhile, so it has to look again.
async function syncOnce(accessToken, onDataStored) {
  const storedRecord = await readStoredRecord()
  if (!storedRecord || !getEncryptedUserDataSessionPasscode()) return { status: 'nothing_stored' }
  const syncState = await readDriveSyncState()
  const { activeFile, otherActiveFiles } = await findActiveDriveFile(accessToken, syncState.fileId)

  if (!activeFile) {
    if (syncState.fileId) return { status: 'question_waiting', comparison: { situation: 'missingFile' } }
    return saveOnDrive(storedRecord, (contentText) => createDriveFile(accessToken, { name: 'body-tracker-data.btenc', contentText, marks: { role: 'active' } }))
  }

  if (syncState.replacementAgreed && syncState.replacementAgreed.version === activeFile.version) {
    if (syncState.replacementAgreed.keepsCopy !== false && !await keepCopyOnDrive(accessToken, activeFile)) return null
    return replaceIfUnchanged(accessToken, activeFile, storedRecord)
  }

  const isVersionKnown = Boolean(activeFile.version) && activeFile.version === syncState.version
    && activeFile.id === syncState.fileId && storedRecord.dataId === syncState.dataIdOnDrive
  if (isVersionKnown) {
    // This device's data went into the older file, so the other one is not needed.
    for (const otherFile of otherActiveFiles) await changeDriveFileDetails(accessToken, otherFile.id, { appProperties: { role: 'kept' } })
    if (storedRecord.iv === syncState.recordOnDrive) {
      await noteThatDriveHasRecord(storedRecord)
      return { status: 'ok' }
    }
    await makeDailyBackupOnDrive(accessToken, activeFile)
    return replaceIfUnchanged(accessToken, activeFile, storedRecord)
  }

  const comparison = await compareWithActiveDriveFile(accessToken, activeFile, { storedRecord, formerSalts: syncState.formerSalts })
  if (!comparison) return null
  if (comparison.situation === 'otherVersion') return { status: 'file_of_other_version' }
  if (comparison.situation !== 'sameData') return { status: 'question_waiting', comparison: { ...comparison, storedRecord } }
  await mergeDriveDataIntoStoredData(comparison.driveData, comparison.driveFile, { base: 'device', expectedRecord: storedRecord, onDataStored })
  return null
}

export async function syncWithActiveDriveFile({ onDataStored } = {}) {
  const deviceSettings = await getDeviceSpecificUserSettings()
  if (!deviceSettings?.googleDriveSyncEnabled) return { status: 'sync_off' }
  const accessToken = deviceSettings.googleDriveAutoSyncAccessToken
  if (!accessToken) return { status: 'sign_in_needed' }
  for (let i = 0; i < MOST_TRIES; i++) {
    const syncResult = await syncOnce(accessToken, onDataStored)
    if (syncResult) return syncResult
  }
  return { status: 'failed' }
}
