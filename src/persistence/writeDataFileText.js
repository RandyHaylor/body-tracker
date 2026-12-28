// The text of a data file (.btenc), also of a backup on Google Drive: the encrypted
// record as JSON.

export function writeDataFileText(encryptedRecord) {
  return JSON.stringify(encryptedRecord)
}
