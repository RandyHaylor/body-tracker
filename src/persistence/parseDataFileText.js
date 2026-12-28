// Reads the text of a data file (.btenc). Returns
//   { kind: 'dataFile', record }  record: see encryptedRecordFormat.js
//   { kind: 'otherVersion' }      a data file saved by another version of the app
//   { kind: 'notADataFile' }      anything else

import { ENCRYPTED_RECORD_FORMAT } from '../encryption/encryptedRecordFormat.js'
import { readEncryptedRecord } from '../encryption/readEncryptedRecord.js'

export function parseDataFileText(fileText) {
  let parsedFile
  try {
    parsedFile = JSON.parse(fileText)
  } catch (parseError) {
    return { kind: 'notADataFile' }
  }
  if (parsedFile?.salt === undefined) return { kind: 'notADataFile' }
  if (parsedFile.format !== ENCRYPTED_RECORD_FORMAT) return { kind: 'otherVersion' }
  const record = readEncryptedRecord(parsedFile)
  return record ? { kind: 'dataFile', record } : { kind: 'notADataFile' }
}
