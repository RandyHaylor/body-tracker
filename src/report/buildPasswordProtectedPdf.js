// Builds a password-protected PDF 2.0 file (AES-256, ISO 32000-2 revision 6)
// from laid-out pages, with Web Crypto only. Standard PDF readers ask for the
// password. Nothing about the content is outside the encryption.
//   pageContents: see layOutReportPages. Returns the file as bytes.

import { calculatePdfPasswordHash } from './calculatePdfPasswordHash.js'
import { encryptAesCbcWithoutPadding } from './encryptAesCbcWithoutPadding.js'
import { joinByteArrays } from './joinByteArrays.js'

const LONGEST_PASSWORD_BYTES = 127
const EMPTY_BYTES = new Uint8Array(0)
const ZERO_VECTOR = new Uint8Array(16)
// Everything is allowed once the file is open; reserved bits as the standard asks.
const PERMISSION_FLAGS = -4

const encodeText = (text) => new TextEncoder().encode(text)
const createRandomBytes = (byteCount) => globalThis.crypto.getRandomValues(new Uint8Array(byteCount))
const formatAsHex = (bytes) => '<' + Array.from(bytes, (oneByte) => oneByte.toString(16).padStart(2, '0')).join('') + '>'

// The password entry (hash and two salts) and the file key locked with it.
async function lockFileKey(passwordBytes, fileKey, userKeyBytes) {
  const validationSalt = createRandomBytes(8)
  const keySalt = createRandomBytes(8)
  const passwordEntry = joinByteArrays([await calculatePdfPasswordHash(passwordBytes, validationSalt, userKeyBytes), validationSalt, keySalt])
  const lockingKey = await calculatePdfPasswordHash(passwordBytes, keySalt, userKeyBytes)
  return { passwordEntry, lockedFileKey: await encryptAesCbcWithoutPadding(lockingKey, ZERO_VECTOR, fileKey) }
}

async function buildEncryptionDictionary(password, fileKey) {
  const passwordBytes = encodeText(password.normalize('NFKC')).slice(0, LONGEST_PASSWORD_BYTES)
  const userLock = await lockFileKey(passwordBytes, fileKey, EMPTY_BYTES)
  // A separate owner password is not offered, so it is random and thrown away.
  const ownerLock = await lockFileKey(createRandomBytes(32), fileKey, userLock.passwordEntry)
  const permissionBytes = new Uint8Array(16)
  new DataView(permissionBytes.buffer).setInt32(0, PERMISSION_FLAGS, true)
  permissionBytes.fill(255, 4, 8)
  permissionBytes.set(encodeText('Tadb'), 8)
  permissionBytes.set(createRandomBytes(4), 12)
  const lockedPermissions = await encryptAesCbcWithoutPadding(fileKey, ZERO_VECTOR, permissionBytes)
  return '<< /Filter /Standard /V 5 /R 6 /Length 256 /P ' + PERMISSION_FLAGS
    + ' /CF << /StdCF << /CFM /AESV3 /AuthEvent /DocOpen /Length 32 >> >> /StmF /StdCF /StrF /StdCF'
    + ' /U ' + formatAsHex(userLock.passwordEntry) + ' /UE ' + formatAsHex(userLock.lockedFileKey)
    + ' /O ' + formatAsHex(ownerLock.passwordEntry) + ' /OE ' + formatAsHex(ownerLock.lockedFileKey)
    + ' /Perms ' + formatAsHex(lockedPermissions) + ' /EncryptMetadata true >>'
}

export async function buildPasswordProtectedPdf(pageContents, password) {
  if (!password) throw new Error('buildPasswordProtectedPdf: a password is required')
  const fileKey = createRandomBytes(32)
  const streamKey = await globalThis.crypto.subtle.importKey('raw', fileKey, 'AES-CBC', false, ['encrypt'])

  // Object numbers: 1 catalog, 2 pages, 3 and 4 fonts, then a page and its
  // content for each page, and the encryption dictionary last.
  const objectBodies = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Count ' + pageContents.length + ' /Kids [' + pageContents.map((unusedContent, pageIndex) => (5 + 2 * pageIndex) + ' 0 R').join(' ') + '] >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'
  ].map(encodeText)
  for (const [pageIndex, onePageContent] of pageContents.entries()) {
    objectBodies.push(encodeText('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents '
      + (6 + 2 * pageIndex) + ' 0 R >>'))
    const initializationVector = createRandomBytes(16)
    const encryptedContent = new Uint8Array(
      await globalThis.crypto.subtle.encrypt({ name: 'AES-CBC', iv: initializationVector }, streamKey, encodeText(onePageContent))
    )
    objectBodies.push(joinByteArrays([
      encodeText('<< /Length ' + (initializationVector.length + encryptedContent.length) + ' >>\nstream\n'),
      initializationVector, encryptedContent, encodeText('\nendstream')
    ]))
  }
  objectBodies.push(encodeText(await buildEncryptionDictionary(password, fileKey)))

  const fileParts = [encodeText('%PDF-2.0\n%'), new Uint8Array([226, 227, 207, 211]), encodeText('\n')]
  let writtenLength = fileParts.reduce((lengthSum, onePart) => lengthSum + onePart.length, 0)
  const objectOffsets = objectBodies.map((oneBody, objectIndex) => {
    const objectOffset = writtenLength
    const objectBytes = joinByteArrays([encodeText((objectIndex + 1) + ' 0 obj\n'), oneBody, encodeText('\nendobj\n')])
    fileParts.push(objectBytes)
    writtenLength += objectBytes.length
    return objectOffset
  })
  const fileIdentifier = formatAsHex(createRandomBytes(16))
  fileParts.push(encodeText(
    'xref\n0 ' + (objectBodies.length + 1) + '\n0000000000 65535 f \n'
    + objectOffsets.map((oneOffset) => String(oneOffset).padStart(10, '0') + ' 00000 n \n').join('')
    + 'trailer\n<< /Size ' + (objectBodies.length + 1) + ' /Root 1 0 R /Encrypt ' + objectBodies.length + ' 0 R /ID [' + fileIdentifier + ' ' + fileIdentifier + '] >>\n'
    + 'startxref\n' + writtenLength + '\n%%EOF\n'
  ))
  return joinByteArrays(fileParts)
}
