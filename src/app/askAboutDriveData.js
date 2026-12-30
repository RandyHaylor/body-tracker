// Asks what the user has to decide about the data on Google Drive, one window after the
// other, and does what the answers say. The windows only ask (describeSyncQuestion.js).
//   context: { mountElement, applicationState, renderFunctions }
//   comparison: see compareWithActiveDriveFile.js
//   options:
//     isTurningOn                  sync was just turned on
//     checkWhetherScreenIsOpen()   no further window opens once the screen was left:
//                                  over the lock screen it would show health data
//     onDataStored(userData)       awaited before any other save can start
// Resolves to 'answered' (then sync again) or 'notNow', and never if the screen was left.

import { convertIsoTimestampToLocalCalendarDateString } from '../cycles/convertIsoTimestampToLocalCalendarDateString.js'
import { changeDriveSyncState } from '../persistence/changeDriveSyncState.js'
import { formatDateAndTime } from '../ui/formatting/formatDateAndTime.js'
import { formatShortCalendarDate } from '../ui/formatting/formatShortCalendarDate.js'
import { agreeToReplaceDriveFile } from '../deviceSwitching/agreeToReplaceDriveFile.js'
import { countUnsyncedChanges } from '../deviceSwitching/countUnsyncedChanges.js'
import { forgetActiveDriveFile } from '../deviceSwitching/forgetActiveDriveFile.js'
import { keepCopyOnDrive } from '../deviceSwitching/keepCopyOnDrive.js'
import { keepStoredRecordOnDrive } from '../deviceSwitching/keepStoredRecordOnDrive.js'
import { mergeDriveDataAfterAnswer } from '../deviceSwitching/mergeDriveDataAfterAnswer.js'
import { mergeFileIntoStoredData } from '../deviceSwitching/mergeFileIntoStoredData.js'
import { readDataFileNameParts } from '../deviceSwitching/readDataFileNameParts.js'
import { readDayOfDriveFile } from '../deviceSwitching/readDayOfDriveFile.js'
import { readSeenUploadTimestamp } from '../deviceSwitching/readSeenUploadTimestamp.js'
import { recognizeDataRelation } from '../deviceSwitching/recognizeDataRelation.js'
import { takeOverDriveData } from '../deviceSwitching/takeOverDriveData.js'
import { useOneDriveFile } from '../deviceSwitching/useOneDriveFile.js'
import { getDeviceSpecificUserSettings } from '../persistence/getDeviceSpecificUserSettings.js'
import { getEncryptedUserDataSessionPasscode } from '../persistence/getEncryptedUserDataSessionPasscode.js'
import { openEncryptedRecord } from '../persistence/openEncryptedRecord.js'
import { readDriveSyncState } from '../persistence/readDriveSyncState.js'
import { checkWhetherPasscodesAreEqual } from '../security/checkWhetherPasscodesAreEqual.js'
import { askSyncQuestion } from './askSyncQuestion.js'
import { offerStoredDataAsFile } from './offerStoredDataAsFile.js'
import { restoreDriveBackup } from './restoreDriveBackup.js'

const countEntries = (userData) => (userData.userEntries || []).length + (userData.cycleEntries || []).length
const checkWhetherDataIsEmpty = (userData) => countEntries(userData) + (userData.userTopics || []).length
  + (userData.userCycles || []).length + (userData.removedCycles || []).length === 0

// The ID of data is the time it was created, except for older data.
function describeStart(dataId) {
  if (!/^\d{13}$/.test(dataId || '')) return null
  const startDate = convertIsoTimestampToLocalCalendarDateString(new Date(Number(dataId)).toISOString())
  return formatShortCalendarDate(startDate) + ', ' + startDate.slice(0, 4)
}

export async function askAboutDriveData(context, comparison, { isTurningOn = false, checkWhetherScreenIsOpen, onDataStored }) {
  const { situation, driveFile } = comparison
  const deviceData = context.applicationState.userData
  const formerPasscode = getEncryptedUserDataSessionPasscode()
  // The passcode of this device is tried first, in compareWithActiveDriveFile.js.
  let drivePasscode = comparison.driveData ? formerPasscode : null
  let driveData = comparison.driveData

  const askQuestion = (facts, doAnswer) => askSyncQuestion(context, facts, { checkWhetherScreenIsOpen, doAnswer })
  const giveProblem = (isDone) => (isDone ? undefined : 'failed')
  const readAccessToken = async () => (await getDeviceSpecificUserSettings()).googleDriveAutoSyncAccessToken

  async function openWithPasscode({ answer, passcode }) {
    if (answer !== 'open') return undefined
    try {
      driveData = await openEncryptedRecord(driveFile.record, passcode)
      drivePasscode = passcode
      return undefined
    } catch (openingError) {
      if (openingError.code === 'WRONG_PIN') return 'wrongPasscode'
      throw openingError
    }
  }
  const mergeNow = () => mergeDriveDataAfterAnswer({ ...comparison, driveData }, drivePasscode, onDataStored).then(giveProblem)
  const takeOverNow = () => takeOverDriveData({ ...comparison, driveData }, drivePasscode, onDataStored).then(giveProblem)

  async function saveFileFirst() {
    await askQuestion({ questionName: 'saveDeviceDataFirst' }, async ({ answer }) => {
      if (answer === 'saveFile') await offerStoredDataAsFile(context)
    })
  }
  async function sayWhichPasscodeCounts() {
    if (!checkWhetherPasscodesAreEqual(drivePasscode, formerPasscode)) await askQuestion({ questionName: 'drivePasscodeCounts' })
    return 'answered'
  }
  // Null if the user went back.
  async function overwrite() {
    const { answer } = await askQuestion({ questionName: 'overwriteDriveData' }, async ({ answer: chosenAnswer, keepsCopy }) => {
      if (chosenAnswer === 'overwrite') await agreeToReplaceDriveFile(driveFile, { keepsCopy })
    })
    return answer === 'overwrite' ? 'answered' : null
  }

  async function askForSameData() {
    const { answer } = await askQuestion({ questionName: situation }, async (answered) => await openWithPasscode(answered) || (answered.answer === 'open' ? mergeNow() : undefined))
    if (answer === 'overwrite') return await overwrite() || askForSameData()
    return answer === 'open' ? 'answered' : 'notNow'
  }

  async function askAboutOtherData() {
    if (!driveData) {
      const { answer } = await askQuestion({ questionName: isTurningOn ? 'dataFoundOnDrive' : 'otherDataOnDrive' }, async (answered) => {
        if (answered.answer === 'startFresh') await agreeToReplaceDriveFile(driveFile)
        return openWithPasscode(answered)
      })
      if (answer === 'startFresh') return 'answered'
      if (answer === 'overwrite') return await overwrite() || askAboutOtherData()
      if (answer !== 'open') return 'notNow'
    }
    if (checkWhetherDataIsEmpty(deviceData)) {
      if (await takeOverNow()) return 'notNow'
      return sayWhichPasscodeCounts()
    }
    const { answer } = await askQuestion({ questionName: 'mergeDeviceData', entryCount: countEntries(deviceData) }, async ({ answer: chosenAnswer }) => (chosenAnswer === 'merge' ? mergeNow() : undefined))
    if (answer === 'merge') return sayWhichPasscodeCounts()
    if (answer !== 'dontMerge') return 'notNow'
    await saveFileFirst()
    const { answer: confirmation } = await askQuestion({ questionName: 'deleteDeviceData' }, async ({ answer: chosenAnswer }) => (chosenAnswer === 'delete' ? takeOverNow() : undefined))
    return confirmation === 'delete' ? sayWhichPasscodeCounts() : askAboutOtherData()
  }

  async function askAboutRestoredData() {
    const unsyncedChangeCount = countUnsyncedChanges(deviceData, (await readDriveSyncState()).lastSyncTimestamp)
    const isRestoredHere = situation === 'restoredHere'
    const { answer } = await askQuestion({ questionName: situation, unsyncedChangeCount }, async ({ answer: chosenAnswer }) => {
      if (isRestoredHere && chosenAnswer === 'useRestored') await agreeToReplaceDriveFile(driveFile)
    })
    if (answer === 'notNow') return 'notNow'
    if (isRestoredHere && answer === 'useRestored') return 'answered'
    if (!driveData) {
      const { answer: passcodeAnswer } = await askQuestion({ questionName: isRestoredHere ? 'passcodeChangedHere' : 'passcodeChangedElsewhere' }, openWithPasscode)
      if (passcodeAnswer === 'overwrite') return await overwrite() || askAboutRestoredData()
      if (passcodeAnswer !== 'open') return 'notNow'
    }
    if (answer === 'useRestored') {
      if (unsyncedChangeCount > 0) await saveFileFirst()
      return await takeOverNow() ? 'notNow' : 'answered'
    }
    await askQuestion({ questionName: 'saveRestoredDataFirst' }, async ({ answer: chosenAnswer }) => {
      if (chosenAnswer === 'saveBackup') {
        if (isRestoredHere) await keepStoredRecordOnDrive(await readAccessToken(), comparison.storedRecord)
        else if (!await keepCopyOnDrive(await readAccessToken(), driveFile)) return 'failed'
      }
      return mergeNow()
    })
    return 'answered'
  }

  // Several files in use: the user chooses one, the others become backups. One that this
  // device knows to be older than its data is a step back, so it is restored: otherwise
  // the newer data would replace it at once.
  async function askWhichFile() {
    const { driveFiles } = comparison
    const syncState = await readDriveSyncState()
    const latestTimestamp = Math.max(...driveFiles.filter((oneFile) => recognizeDataRelation(oneFile.record, deviceData) === 'same').map((oneFile) => readDataFileNameParts(oneFile).uploadTimestamp))
    const describeFile = (oneFile) => {
      const { uploadTimestamp } = readDataFileNameParts(oneFile)
      return {
        savedText: formatDateAndTime(new Date(uploadTimestamp).toISOString()), sizeInKB: Math.ceil(oneFile.sizeInBytes / 1024),
        relation: recognizeDataRelation(oneFile.record, deviceData), isLatestSave: uploadTimestamp === latestTimestamp, startedText: describeStart(oneFile.record?.dataId)
      }
    }
    const checkIsStepBack = (oneFile) => {
      const seenTimestamp = readSeenUploadTimestamp(oneFile, syncState, deviceData.dataId)
      return seenTimestamp !== null && seenTimestamp < syncState.uploadTimestamps[0]
    }
    // Afterwards the sync asks for each of the others whether it is merged.
    const useFile = async (chosenFile) => {
      const otherFiles = driveFiles.filter((oneFile) => oneFile !== chosenFile)
      const backupIds = await useOneDriveFile(await readAccessToken(), otherFiles)
      await changeDriveSyncState({ filesToOffer: backupIds.filter((unusedId, fileIndex) => otherFiles[fileIndex].record) })
    }

    const { answer } = await askQuestion({ questionName: 'severalFiles', files: driveFiles.map(describeFile) }, async ({ answer: chosenAnswer }) => {
      const chosenFile = driveFiles[chosenAnswer]
      if (chosenFile && !checkIsStepBack(chosenFile)) await useFile(chosenFile)
    })
    const chosenFile = driveFiles[answer]
    if (!chosenFile) return 'notNow'
    if (!checkIsStepBack(chosenFile)) return 'answered'
    const isRestored = await restoreDriveBackup(context, { calendarDate: readDayOfDriveFile(chosenFile), driveFile: chosenFile }, { checkWhetherScreenIsOpen, onDataStored })
    if (!isRestored) return askWhichFile()
    await agreeToReplaceDriveFile(chosenFile)
    await useFile(chosenFile)
    return 'answered'
  }

  // A file that was not chosen: merged, or left as the backup that it is by now.
  async function askWhetherToMergeFile() {
    let fileData = null
    const { uploadTimestamp } = readDataFileNameParts(driveFile)
    const fileDate = formatShortCalendarDate(convertIsoTimestampToLocalCalendarDateString(new Date(uploadTimestamp).toISOString()))

    async function openFile(passcode) {
      try {
        fileData = await openEncryptedRecord(driveFile.record, passcode)
      } catch (openingError) {
        if (openingError.code !== 'WRONG_PIN') throw openingError
        return 'wrongPasscode'
      }
      return await mergeFileIntoStoredData(fileData, onDataStored) ? undefined : 'failed'
    }
    async function stopOffering() {
      const { filesToOffer } = await readDriveSyncState()
      await changeDriveSyncState({ filesToOffer: filesToOffer.filter((fileId) => fileId !== driveFile.id) })
      return 'answered'
    }

    const { answer } = await askQuestion({
      questionName: 'mergeFile', fileDate, relation: recognizeDataRelation(driveFile.record, deviceData), startedText: describeStart(driveFile.record.dataId)
    }, async ({ answer: chosenAnswer }) => {
      if (chosenAnswer !== 'merge') return undefined
      const problemCode = await openFile(formerPasscode)
      // Then its own passcode is asked for next.
      return problemCode === 'wrongPasscode' ? undefined : problemCode
    })
    if (answer === 'merge' && !fileData) {
      const { answer: passcodeAnswer } = await askQuestion({ questionName: 'openFileToMerge', fileDate }, ({ answer: chosenAnswer, passcode }) => (chosenAnswer === 'open' ? openFile(passcode) : undefined))
      if (passcodeAnswer !== 'open') return askWhetherToMergeFile()
    }
    return stopOffering()
  }

  async function askAboutFile(questionName, agreedAnswer, doIt) {
    const { answer } = await askQuestion({ questionName }, async ({ answer: chosenAnswer }) => { if (chosenAnswer === agreedAnswer) await doIt() })
    return answer === agreedAnswer ? 'answered' : 'notNow'
  }

  const askBySituation = {
    severalFiles: askWhichFile,
    fileToMerge: askWhetherToMergeFile,
    missingFile: () => askAboutFile('driveFileMissing', 'save', forgetActiveDriveFile),
    damagedFile: () => askAboutFile('driveFileDamaged', 'replace', () => agreeToReplaceDriveFile(driveFile)),
    passcodeChangedElsewhere: askForSameData,
    passcodeChangedHere: askForSameData,
    otherData: askAboutOtherData,
    restoredElsewhere: askAboutRestoredData,
    restoredHere: askAboutRestoredData
  }
  return askBySituation[situation]()
}
