// The text of a data file (.btenc), also of a backup on Google Drive: the encrypted
// record as JSON. For Google Drive also
//   uploadDetails: { uploadTimestamp, encryptedTimestamps }, see buildDataFileName.js and
//                  encryptUploadTimestamps.js

export function writeDataFileText(encryptedRecord, uploadDetails) {
  return JSON.stringify({ ...encryptedRecord, ...uploadDetails })
}
