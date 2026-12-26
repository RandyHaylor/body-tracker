// The user data as a CSV table (see serializeUserDataIntoCsvText) in a password-protected zip file:
//   { fileName, mimeType, fileBytes }. There is no unprotected CSV. File names
// in a zip are not encrypted, so they say nothing personal.

import { buildPasswordProtectedZip } from '../report/buildPasswordProtectedZip.js'
import { serializeUserDataIntoCsvText } from './serializeUserDataIntoCsvText.js'

export async function createCsvArchiveFile(userData, password, todayDate) {
  // The mark at the start makes Excel read it as UTF-8.
  const tableBytes = new TextEncoder().encode('\ufeff' + serializeUserDataIntoCsvText(userData, todayDate))
  return {
    fileName: 'export.zip',
    mimeType: 'application/zip',
    fileBytes: await buildPasswordProtectedZip('export.csv', tableBytes, password)
  }
}
