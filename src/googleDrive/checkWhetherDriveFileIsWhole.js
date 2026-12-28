// Whether a file on Google Drive holds exactly these bytes, by what Google says about
// it. Google gives the checksum "if available"; without it, the size has to do.

async function calculateSha256Text(contentBytes) {
  const hashBytes = new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256', contentBytes))
  return [...hashBytes].map((oneByte) => oneByte.toString(16).padStart(2, '0')).join('')
}

export async function checkWhetherDriveFileIsWhole(driveFile, contentBytes) {
  if (driveFile.checksum) return await calculateSha256Text(contentBytes) === driveFile.checksum
  return contentBytes.length === driveFile.sizeInBytes
}
