// Restores a backup from Google Drive, chosen on the backup screen: its passcode, a
// typed "delete", then whether to set a new passcode. Until the last answer nothing is
// changed.
//   context: { mountElement, renderFunctions }
//   backup: see listDriveBackups.js
//   options: { checkWhetherScreenIsOpen(), onDataStored(userData) }
// Resolves to whether it is restored.

import { downloadDriveFile } from '../googleDrive/downloadDriveFile.js'
import { restoreUserData } from '../deviceSwitching/restoreUserData.js'
import { getDeviceSpecificUserSettings } from '../persistence/getDeviceSpecificUserSettings.js'
import { openEncryptedRecord } from '../persistence/openEncryptedRecord.js'
import { parseDataFileText } from '../persistence/parseDataFileText.js'
import { logProblem } from '../logging/logProblem.js'
import { askSyncQuestion } from './askSyncQuestion.js'

export async function restoreDriveBackup(context, backup, { checkWhetherScreenIsOpen, onDataStored }) {
  const { calendarDate, driveFile } = backup
  const askQuestion = (facts, doAnswer) => askSyncQuestion(context, facts, { checkWhetherScreenIsOpen, doAnswer })
  let parsedFile = null
  let restoredData = null

  const { answer: openingAnswer } = await askQuestion({ questionName: 'openBackup', calendarDate }, async function openBackup({ answer, passcode }) {
    if (answer !== 'open') return undefined
    if (!parsedFile) {
      const fileText = await downloadDriveFile((await getDeviceSpecificUserSettings()).googleDriveAutoSyncAccessToken, driveFile)
      if (fileText === null) return 'failed'
      parsedFile = parseDataFileText(fileText)
    }
    if (parsedFile.kind !== 'dataFile') return parsedFile.kind
    try {
      restoredData = await openEncryptedRecord(parsedFile.record, passcode)
      return undefined
    } catch (openingError) {
      if (openingError.code === 'WRONG_PIN') return 'wrongPasscode'
      throw openingError
    }
  })
  if (openingAnswer !== 'open') return false
  const { answer: confirmation } = await askQuestion({ questionName: 'restoreBackup', calendarDate })
  if (confirmation !== 'restore') return false

  const restoreNow = async (newPasscode) => (await restoreUserData(restoredData, { newPasscode, onDataStored }) ? undefined : 'failed')
  const { answer: passcodeAnswer } = await askQuestion({ questionName: 'newPasscodeAfterRestore' }, ({ answer }) => (answer === 'keepCurrent' ? restoreNow() : undefined))
  if (passcodeAnswer === 'keepCurrent') return true
  if (!checkWhetherScreenIsOpen()) return false
  return new Promise(function askForNewPasscode(resolve) {
    context.renderFunctions.renderChangePasscodeScreen(context.mountElement, { currentPasscodeIsAsked: false }, {
      async onPasscodeChangeRequested({ newPasscode }) {
        try {
          const problemCode = await restoreNow(newPasscode)
          if (problemCode) return problemCode
        } catch (restoreError) {
          logProblem('The backup could not be restored', restoreError)
          return 'failed'
        }
        resolve(true)
        return undefined
      },
      onCancelled() { resolve(false) }
    })
  })
}
