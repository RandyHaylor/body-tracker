// The words and buttons of every question about the data on Google Drive. Most
// texts are those the user reviewed on 2026-12-27.
//
// Signature: describeSyncQuestion({ questionName, ...facts })
//   facts: entryCount (mergeDeviceData), unsyncedChangeCount (restoredElsewhere),
//          calendarDate (openBackup, restoreBackup), files (severalFiles: { savedText,
//          sizeInKB, relation, isLatestSave, startedText } of each. The answer is its place
//          in the list, as text), fileDate, relation, startedText (mergeFile).
//          relation: see recognizeDataRelation.js
// Returns { titleText, explanationText, buttons: [{ answer, text, noteText?, look, isWide? }],
//           field?, checkText? }, see renderQuestionWindow.js.

import { formatWeekdayAndDate } from '../../formatting/formatWeekdayAndDate.js'

const WORD_TO_TYPE = 'delete'
const FORMER_DATA_WARNING_TEXT = 'Things you had deleted or changed can come back or disappear.'
const MERGE_WARNING_TEXT = '\n\nIf you merge, things you had deleted or changed can come back or disappear.'

const buildButton = (answer, text, look, isWide = false) => ({ answer, text, look, isWide })
const NOT_NOW_BUTTON = buildButton('notNow', 'Not now', 'quiet')
const WIDE_NOT_NOW_BUTTON = buildButton('notNow', 'Not now', 'quiet', true)
const CANCEL_BUTTON = buildButton('cancel', 'Cancel', 'quiet')
const OK_BUTTON = buildButton('ok', 'OK', 'main', true)
const OVERWRITE_BUTTON = buildButton('overwrite', 'Overwrite the data on Google Drive', 'quiet', true)

const askForPasscode = (titleText, explanationText, ...otherButtons) => ({
  titleText, explanationText,
  field: { placeholder: 'Enter passcode', isMasked: true, answer: 'open' },
  buttons: [buildButton('open', 'Continue', 'main'), ...otherButtons]
})
const askToTypeDelete = (titleText, explanationText, answer, buttonText) => ({
  titleText, explanationText,
  field: { placeholder: "Type '" + WORD_TO_TYPE + "' to confirm", isMasked: false, neededText: WORD_TO_TYPE, answer },
  buttons: [buildButton(answer, buttonText, 'danger'), CANCEL_BUTTON]
})

function describeRelation({ relation, isLatestSave, startedText }) {
  if (relation === 'same') return 'Same data as on this device, ' + (isLatestSave ? 'the latest save' : 'an older save')
  return {
    beforeRestore: 'Same data as on this device, from before a restore',
    restoredElsewhere: 'Same data as on this device, restored from a backup',
    unreadable: "Can't be read"
  }[relation] || 'Different data' + (startedText ? ', started ' + startedText : '')
}
function describeEntries(entryCount) {
  if (!entryCount) return 'data'
  return entryCount + (entryCount === 1 ? ' entry' : ' entries')
}
function describeUnsyncedChanges(changeCount) {
  if (!changeCount) return ''
  return changeCount === 1
    ? '\n\nThis device has 1 change that was never synced. It is lost if you use the restored data.'
    : '\n\nThis device has ' + changeCount + ' changes that were never synced. They are lost if you use the restored data.'
}

const DESCRIPTIONS = {
  dataFoundOnDrive: () => askForPasscode('Data on Google Drive',
    'There is already Body Tracker data on this Google Drive. Enter its passcode to use it.',
    CANCEL_BUTTON, buildButton('startFresh', 'Start fresh and keep the old file', 'quiet', true)),
  mergeDeviceData: ({ entryCount }) => ({
    titleText: "Merge this device's data?",
    explanationText: "The data on Google Drive is different from the data on this device. Merge this device's " + describeEntries(entryCount) + ' into it?',
    buttons: [buildButton('merge', 'Merge', 'main'), buildButton('dontMerge', "Don't merge", 'quiet'), WIDE_NOT_NOW_BUTTON]
  }),
  saveDeviceDataFirst: () => ({
    titleText: "Save this device's data as a file first?",
    explanationText: "Without a file, you can't get it back.",
    buttons: [buildButton('saveFile', 'Save file', 'main', true), buildButton('continue', 'Continue without', 'quiet', true)]
  }),
  deleteDeviceData: () => askToTypeDelete("Delete this device's data?",
    'The data from Google Drive takes its place.', 'delete', 'Delete'),
  drivePasscodeCounts: () => ({
    titleText: 'Your passcode',
    explanationText: 'From now on, this device opens with the passcode of your Google Drive data.',
    buttons: [OK_BUTTON]
  }),
  passcodeChangedElsewhere: () => askForPasscode('Enter the new passcode',
    'The passcode for your synced data on Google Drive was changed. Enter the new passcode to sync.', NOT_NOW_BUTTON, OVERWRITE_BUTTON),
  passcodeChangedHere: () => askForPasscode('Enter your former passcode',
    'Google Drive has newer data that still uses your former passcode. Enter your former passcode to sync.', NOT_NOW_BUTTON),
  otherDataOnDrive: () => askForPasscode('Other data on Google Drive',
    'There is data on Google Drive that uses a different passcode. Enter that passcode to sync it, or overwrite it with the data on this device.',
    NOT_NOW_BUTTON, OVERWRITE_BUTTON),
  overwriteDriveData: () => ({
    ...askToTypeDelete('Overwrite the data on Google Drive?', 'The data on this device takes its place.', 'overwrite', 'Overwrite'),
    checkText: 'Keep a copy of it on Google Drive'
  }),
  severalFiles: ({ files }) => ({
    titleText: 'Which file should be used?',
    explanationText: 'There are ' + files.length + ' Body Tracker files on your Google Drive, and only one can be in use. Next you choose whether to merge the others into it.',
    buttons: [...files.map((oneFile, fileIndex) => ({
      ...buildButton(String(fileIndex), 'Saved ' + oneFile.savedText + ' · ' + oneFile.sizeInKB + ' KB', 'quiet', true), noteText: describeRelation(oneFile)
    })), WIDE_NOT_NOW_BUTTON]
  }),
  mergeFile: ({ fileDate, relation, startedText }) => ({
    titleText: 'Merge the file from ' + fileDate + '?',
    explanationText: (relation === 'same' ? 'It is another save of the same data. Merging adds anything that is missing in the file you chose.'
      : relation === 'beforeRestore' ? 'It is your data from before a backup was restored. ' + FORMER_DATA_WARNING_TEXT
        : 'It is different data' + (startedText ? ', started ' + startedText : '') + '. Merging adds all its entries and topics to the file you chose. If it was saved with another passcode, you need that one.')
      + '\n\nThe file stays as a backup either way.',
    buttons: [buildButton('merge', 'Merge', 'main', true), buildButton('dontMerge', "Don't merge, keep it as a backup", 'quiet', true)]
  }),
  openFileToMerge: ({ fileDate }) => askForPasscode('Enter the passcode of that file',
    'The file from ' + fileDate + ' was saved with another passcode.', CANCEL_BUTTON),
  driveFileMissing: () => ({
    titleText: 'File missing',
    explanationText: "Your data file is missing on Google Drive. Save this device's data there again?\n\nIf you signed in with another Google account, choose Not now.",
    buttons: [buildButton('save', 'Save again', 'main'), NOT_NOW_BUTTON]
  }),
  driveFileDamaged: () => ({
    titleText: "File can't be read",
    explanationText: "The data on Google Drive can't be read. Replace it with the data on this device? The damaged file is kept.",
    buttons: [buildButton('replace', 'Replace', 'main'), NOT_NOW_BUTTON]
  }),
  driveFileOfOtherVersion: () => ({
    titleText: 'Sync is waiting',
    explanationText: "The data on Google Drive was saved by another version of the app. This version can't open it. Your data is safe on this device.",
    buttons: [OK_BUTTON]
  }),
  driveIsFull: () => ({
    titleText: 'Google storage full',
    explanationText: "Your Google storage is full. Your data is safe on this device, but it isn't synced.",
    buttons: [OK_BUTTON]
  }),
  restoredElsewhere: ({ unsyncedChangeCount }) => ({
    titleText: 'Your data was restored from a backup',
    explanationText: 'This was done on another device.' + describeUnsyncedChanges(unsyncedChangeCount) + MERGE_WARNING_TEXT,
    buttons: [
      buildButton('useRestored', 'Use the restored data (suggested)', 'main', true),
      buildButton('merge', "Merge this device's data in", 'quiet', true), WIDE_NOT_NOW_BUTTON
    ]
  }),
  restoredHere: () => ({
    titleText: 'Google Drive has the data from before',
    explanationText: 'You restored a backup on this device. If you replace the file on Google Drive, a copy of it is kept.' + MERGE_WARNING_TEXT,
    buttons: [
      buildButton('useRestored', 'Replace it with the restored data (suggested)', 'main', true),
      buildButton('merge', 'Merge', 'quiet', true), WIDE_NOT_NOW_BUTTON
    ]
  }),
  saveRestoredDataFirst: () => ({
    titleText: 'Save a backup first?',
    explanationText: 'With a separate backup of the restored data, you can go back to it if you don\'t like the result.',
    buttons: [buildButton('saveBackup', 'Save backup', 'main', true), buildButton('continue', 'Continue without', 'quiet', true)]
  }),
  openBackup: ({ calendarDate }) => askForPasscode('Restore a backup',
    'Backup of ' + formatWeekdayAndDate(calendarDate) + '. Enter the passcode it was made with.', CANCEL_BUTTON),
  restoreBackup: ({ calendarDate }) => askToTypeDelete('Restore this backup?',
    'Your data goes back to ' + formatWeekdayAndDate(calendarDate) + '. The data you have now is kept as a file on your Google Drive.', 'restore', 'Restore'),
  newPasscodeAfterRestore: () => ({
    titleText: 'Set a new passcode?',
    explanationText: 'You can also go on with the passcode you use now.',
    buttons: [buildButton('setNew', 'Set new passcode', 'main', true), buildButton('keepCurrent', 'Keep the current one', 'quiet', true)]
  }),
  mergeFormerData: () => ({
    titleText: 'Merge older data?',
    explanationText: 'This file is from before your data was restored or replaced. ' + FORMER_DATA_WARNING_TEXT,
    buttons: [
      buildButton('saveBackup', 'Save a backup, then merge', 'main', true),
      buildButton('continue', 'Merge without a backup', 'quiet', true), { ...CANCEL_BUTTON, isWide: true }
    ]
  })
}

export function describeSyncQuestion({ questionName, ...facts }) {
  return DESCRIPTIONS[questionName](facts)
}
