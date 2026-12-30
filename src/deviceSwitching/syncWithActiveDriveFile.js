// Brings this device and the active file on Google Drive in step. Without a question if
// both hold the same data; otherwise nothing is merged or replaced before the user has
// answered. The data on this device is always stored first, so a problem here never
// costs a change. If the check does not work, nothing is saved on Drive.
//
// The name of the file has the ID of the data and the timestamp of its upload (see
// buildDataFileName.js; rules by the user, 2026-12-30). With the same ID:
//   the timestamp is in this device's list   it has everything that is in the file.
//                                            Without changes and with the latest
//                                            timestamp there is nothing to do, else upload
//   it is not, this device has no changes,   Drive is only ahead: its data is taken over
//   and the file's list has our latest
//   anything else                            merge, then upload
// Only the last two need a download.
//
//   options.onDataStored  gets the data with the changes from Drive, once it is stored
//                         on this device, awaited before any other save can start
// Returns { status, comparison? }:
//   'ok'                     in step
//   'sync_off', 'sign_in_needed', 'nothing_stored'
//   'question_waiting'       comparison: see compareWithActiveDriveFile.js, or
//                            { situation: 'missingFile' }, or
//                            { situation: 'severalFiles', driveFiles }: each with its
//                            record, or null if it can't be read, or in step
//                            { situation: 'fileToMerge', driveFile }: not chosen before
//   'file_of_other_version'  saved by another version of the app: it stays as it is
//   'failed'                 the file kept changing
// Throws a GoogleDriveProblem.

import { buildDataFileName } from '../googleDrive/buildDataFileName.js'
import { checkWhetherDriveFileIsWhole } from '../googleDrive/checkWhetherDriveFileIsWhole.js'
import { createDriveFile } from '../googleDrive/createDriveFile.js'
import { downloadDriveFile } from '../googleDrive/downloadDriveFile.js'
import { readDriveFile } from '../googleDrive/readDriveFile.js'
import { replaceDriveFileContent } from '../googleDrive/replaceDriveFileContent.js'
import { logProblem } from '../logging/logProblem.js'
import { logStep } from '../logging/logStep.js'
import { getDeviceSpecificUserSettings } from '../persistence/getDeviceSpecificUserSettings.js'
import { getEncryptedUserDataSessionPasscode } from '../persistence/getEncryptedUserDataSessionPasscode.js'
import { changeDriveSyncState } from '../persistence/changeDriveSyncState.js'
import { readDriveSyncState } from '../persistence/readDriveSyncState.js'
import { parseDataFileText } from '../persistence/parseDataFileText.js'
import { writeDataFileText } from '../persistence/writeDataFileText.js'
import { combineUploadTimestamps } from './combineUploadTimestamps.js'
import { compareWithActiveDriveFile } from './compareWithActiveDriveFile.js'
import { createUploadTimestamp } from './createUploadTimestamp.js'
import { encryptUploadTimestamps } from './encryptUploadTimestamps.js'
import { findActiveDriveFiles } from './findActiveDriveFiles.js'
import { keepCopyOnDrive } from './keepCopyOnDrive.js'
import { makeDailyBackupOnDrive } from './makeDailyBackupOnDrive.js'
import { mergeDriveDataIntoStoredData } from './mergeDriveDataIntoStoredData.js'
import { noteThatDriveHasRecord } from './noteThatDriveHasRecord.js'
import { performBackupMaintenance } from './performBackupMaintenance.js'
import { readDataFileNameParts } from './readDataFileNameParts.js'
import { readSeenUploadTimestamp } from './readSeenUploadTimestamp.js'
import { readStoredRecord } from './readStoredRecord.js'
import { takeOverDriveData } from './takeOverDriveData.js'

const MOST_TRIES = 5

// The stored record goes up as it is. Taken now, so that it holds the latest changes.
//   replacedTimestamps: of the file that it replaces
async function saveOnDrive(expectedRecord, replacedTimestamps, sendFile) {
  const exportTimestamp = new Date().toISOString()
  const storedRecord = await readStoredRecord()
  const passcode = getEncryptedUserDataSessionPasscode()
  if (!passcode || storedRecord?.dataId !== expectedRecord.dataId || storedRecord.salt !== expectedRecord.salt) return null
  const formerTimestamps = (await readDriveSyncState()).uploadTimestamps
  const uploadTimestamp = createUploadTimestamp([...formerTimestamps, ...replacedTimestamps])
  const uploadTimestamps = combineUploadTimestamps([uploadTimestamp], formerTimestamps)
  const contentText = writeDataFileText(storedRecord, {
    uploadTimestamp, encryptedTimestamps: await encryptUploadTimestamps(uploadTimestamps, storedRecord, passcode)
  })
  const savedFile = await sendFile({ name: buildDataFileName({ dataId: storedRecord.dataId, uploadTimestamp }), contentText })
  const seenOnDrive = { fileId: savedFile.id, uploadTimestamps, contentOnDrive: { uploadTimestamp, contentMark: savedFile.contentMark } }
  if (!await checkWhetherDriveFileIsWhole(savedFile, new TextEncoder().encode(contentText))) {
    // It is this device's own save, so it can simply be made again.
    logStep('The data arrived damaged on Google Drive')
    await changeDriveSyncState({ ...seenOnDrive, recordOnDrive: null, replacementAgreed: null })
    return null
  }
  // If this device's data was replaced during the save, the agreement to replace the file
  // on Drive now is about the content that was just saved.
  const { replacementAgreed } = await readDriveSyncState()
  const isReplacedMeanwhile = Boolean(replacementAgreed) && (await readStoredRecord())?.dataId !== storedRecord.dataId
  await noteThatDriveHasRecord(storedRecord, {
    exportTimestamp, moreFields: { ...seenOnDrive, replacementAgreed: isReplacedMeanwhile ? { ...replacementAgreed, contentMark: savedFile.contentMark } : null }
  })
  logStep('This device and Google Drive are in step')
  return { status: 'ok' }
}

async function replaceIfUnchanged(accessToken, activeFile, storedRecord) {
  const latestFile = await readDriveFile(accessToken, activeFile.id)
  if (latestFile?.name !== activeFile.name || latestFile.contentMark !== activeFile.contentMark) return null
  return saveOnDrive(storedRecord, [readDataFileNameParts(activeFile).uploadTimestamp], (savedFile) => replaceDriveFileContent(accessToken, activeFile.id, savedFile))
}

async function addRecord(accessToken, driveFile) {
  const fileText = await downloadDriveFile(accessToken, driveFile)
  return { ...driveFile, record: (fileText && parseDataFileText(fileText).record) || null }
}

// Null: something changed meanwhile, so it has to look again.
async function syncOnce(accessToken, onDataStored) {
  const storedRecord = await readStoredRecord()
  if (!storedRecord || !getEncryptedUserDataSessionPasscode()) return { status: 'nothing_stored' }
  const syncState = await readDriveSyncState()
  const activeFiles = await findActiveDriveFiles(accessToken, syncState.fileId)
  if (activeFiles.length > 1) {
    const driveFiles = []
    for (const oneFile of activeFiles) driveFiles.push(await addRecord(accessToken, oneFile))
    return { status: 'question_waiting', comparison: { situation: 'severalFiles', driveFiles } }
  }

  const [activeFile] = activeFiles
  if (!activeFile) {
    if (syncState.fileId) return { status: 'question_waiting', comparison: { situation: 'missingFile' } }
    return saveOnDrive(storedRecord, [], (savedFile) => createDriveFile(accessToken, { ...savedFile, marks: { role: 'active' } }))
  }

  if (syncState.replacementAgreed?.contentMark === activeFile.contentMark) {
    if (syncState.replacementAgreed.keepsCopy !== false && !await keepCopyOnDrive(accessToken, activeFile)) return null
    return replaceIfUnchanged(accessToken, activeFile, storedRecord)
  }

  const hasNoChanges = storedRecord.iv === syncState.recordOnDrive
  const latestTimestamp = syncState.uploadTimestamps[0]
  const seenTimestamp = readSeenUploadTimestamp(activeFile, syncState, storedRecord.dataId)
  if (seenTimestamp !== null) {
    if (hasNoChanges && seenTimestamp === latestTimestamp) {
      await noteThatDriveHasRecord(storedRecord, { moreFields: { fileId: activeFile.id } })
      return { status: 'ok' }
    }
    await makeDailyBackupOnDrive(accessToken, activeFile)
    return replaceIfUnchanged(accessToken, activeFile, storedRecord)
  }

  const comparison = await compareWithActiveDriveFile(accessToken, activeFile, { storedRecord, formerSalts: syncState.formerSalts })
  if (!comparison) return null
  if (comparison.situation === 'otherVersion') return { status: 'file_of_other_version' }
  if (comparison.situation !== 'sameData') return { status: 'question_waiting', comparison: { ...comparison, storedRecord } }
  const { driveFile, driveData } = comparison
  if (hasNoChanges && driveFile.uploadTimestamp > latestTimestamp && driveFile.uploadTimestamps.includes(latestTimestamp)) {
    await takeOverDriveData({ ...comparison, storedRecord }, getEncryptedUserDataSessionPasscode(), onDataStored, { onlyIfUnchanged: true })
  } else await mergeDriveDataIntoStoredData(driveData, driveFile, { base: 'device', expectedRecord: storedRecord, onDataStored })
  return null
}

// The data is safe by now, so a problem here waits for the next sync.
async function sortBackupsIfDue(accessToken) {
  if (!(await readDriveSyncState()).backupsAreDue) return
  try {
    if (await performBackupMaintenance(accessToken)) await changeDriveSyncState({ backupsAreDue: false })
  } catch (driveProblem) {
    logProblem('The backups could not be sorted. The next sync tries again', driveProblem)
  }
}

async function findFileToOffer(accessToken) {
  const { filesToOffer } = await readDriveSyncState()
  for (const fileId of filesToOffer) {
    const foundFile = await readDriveFile(accessToken, fileId)
    const driveFile = foundFile && await addRecord(accessToken, foundFile)
    if (driveFile?.record) return { status: 'question_waiting', comparison: { situation: 'fileToMerge', driveFile } }
  }
  if (filesToOffer.length > 0) await changeDriveSyncState({ filesToOffer: [] })
  return null
}

export async function syncWithActiveDriveFile({ onDataStored } = {}) {
  const deviceSettings = await getDeviceSpecificUserSettings()
  if (!deviceSettings?.googleDriveSyncEnabled) return { status: 'sync_off' }
  const accessToken = deviceSettings.googleDriveAutoSyncAccessToken
  if (!accessToken) return { status: 'sign_in_needed' }
  for (let i = 0; i < MOST_TRIES; i++) {
    const syncResult = await syncOnce(accessToken, onDataStored)
    if (syncResult?.status === 'ok') {
      await sortBackupsIfDue(accessToken)
      return await findFileToOffer(accessToken) || syncResult
    }
    if (syncResult) return syncResult
  }
  return { status: 'failed' }
}
