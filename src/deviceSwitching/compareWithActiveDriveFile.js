// Downloads the active file, finds out what it is to the data on this device, and opens
// it if this device's passcode is the right one. Changes nothing. Returns
//   null                                     try again: it changed or arrived damaged
//   { situation, driveFile, driveData }      see recognizeDriveFileSituation.js, and
//                                            'otherVersion'. driveData only if it opened.
//                                            driveFile: the description, and its record

import { downloadDriveFile } from '../googleDrive/downloadDriveFile.js'
import { getEncryptedUserDataSessionPasscode } from '../persistence/getEncryptedUserDataSessionPasscode.js'
import { openEncryptedRecord } from '../persistence/openEncryptedRecord.js'
import { parseDataFileText } from '../persistence/parseDataFileText.js'
import { recognizeDriveFileSituation } from './recognizeDriveFileSituation.js'

async function openIfPossible(encryptedRecord) {
  try {
    return await openEncryptedRecord(encryptedRecord, getEncryptedUserDataSessionPasscode())
  } catch (openingError) {
    // Any other reason says nothing about the file.
    if (openingError.code === 'WRONG_PIN' || openingError.code === 'CORRUPTED_DATA') return null
    throw openingError
  }
}

export async function compareWithActiveDriveFile(accessToken, activeFile, { storedRecord, formerSalts }) {
  const fileText = await downloadDriveFile(accessToken, activeFile)
  if (fileText === null) return null
  const parsedFile = parseDataFileText(fileText)
  if (parsedFile.kind === 'otherVersion') return { situation: 'otherVersion', driveFile: activeFile }
  if (parsedFile.kind !== 'dataFile') return { situation: 'damagedFile', driveFile: activeFile }

  const driveFile = { ...activeFile, record: parsedFile.record }
  const driveData = await openIfPossible(parsedFile.record)
  const situation = recognizeDriveFileSituation({
    device: { dataId: storedRecord.dataId, formerDataIds: storedRecord.formerDataIds, salt: storedRecord.salt, formerSalts },
    driveFile: parsedFile.record,
    doesNotOpen: driveData === null
  })
  // Nothing is merged without a question if the two contradict each other.
  return { situation: situation === 'unknown' ? 'otherData' : situation, driveFile, driveData }
}
