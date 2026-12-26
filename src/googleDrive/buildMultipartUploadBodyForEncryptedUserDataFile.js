// Builds the multipart FormData for the Google Drive
// uploadType=multipart endpoint. Mirrors v1 uploadFile lines 463-469:
//   form.append('metadata', new Blob([JSON.stringify({ name, parents: [folderId] })], { type: 'application/json' }))
//   form.append('file', fileData)
// FormData autogenerates the multipart boundary header.

export function buildMultipartUploadBodyForEncryptedUserDataFile(
  fileName,
  folderId,
  fileBlob
) {
  const metadata = { name: fileName, parents: [folderId] }
  const form = new FormData()
  form.append(
    'metadata',
    new Blob([JSON.stringify(metadata)], { type: 'application/json' })
  )
  form.append('file', fileBlob)
  return form
}
