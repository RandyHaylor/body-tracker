// Hands a finished file to the browser's download.

export function offerFileForDownload(ownerDocument, { fileName, mimeType, fileBytes }) {
  const objectUrl = URL.createObjectURL(new Blob([fileBytes], { type: mimeType }))
  const downloadLink = ownerDocument.createElement('a')
  downloadLink.href = objectUrl
  downloadLink.setAttribute('download', fileName)
  ownerDocument.body.appendChild(downloadLink)
  downloadLink.click()
  downloadLink.remove()
  // The browser needs the address a moment longer to start the download.
  setTimeout(() => URL.revokeObjectURL(objectUrl), 60000)
}
