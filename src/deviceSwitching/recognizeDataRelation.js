// What the data of a file on Google Drive is to the data on this device, by the readable
// part of its record:
//   'same'               the same data
//   'beforeRestore'      this device's data from before a backup was restored
//   'restoredElsewhere'  this device's data, after another device restored a backup
//   'different'          nothing in common
//   'unreadable'         no record

export function recognizeDataRelation(fileRecord, deviceData) {
  if (!fileRecord) return 'unreadable'
  if (fileRecord.dataId === deviceData.dataId) return 'same'
  if ((deviceData.formerDataIds || []).includes(fileRecord.dataId)) return 'beforeRestore'
  return fileRecord.formerDataIds.includes(deviceData.dataId) ? 'restoredElsewhere' : 'different'
}
