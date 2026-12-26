// Builds the canonical encrypted-backup filename. v1 lines 425-426:
//   const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)
//   const fileName = `body-tracker-data-${timestamp}.btenc`

export function buildEncryptedUserDataBackupFileName(date = new Date()) {
  const timestamp = date.toISOString().replace(/[:.]/g, '-').slice(0, 19)
  return `body-tracker-data-${timestamp}.btenc`
}
