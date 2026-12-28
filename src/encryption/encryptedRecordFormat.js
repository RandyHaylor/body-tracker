// The number of the format in which this version of the app writes encrypted
// records:
//   { format, dataId, formerDataIds, keyDerivation, salt, iv, ciphertext }
// Everything but the ciphertext is readable without the passcode. keyDerivation: see
// keyDerivationParameters.js. salt, iv and
// ciphertext are base64 text. The ciphertext is the user data as JSON, compressed
// with gzip and then encrypted with AES-256-GCM. The other fields are protected:
// if one is changed, the record does not open.
//
// Every change to the format needs a new number: a record with another one is never
// opened, and never counts as a wrong passcode. All formats have the fields `format`
// and `salt`.

export const ENCRYPTED_RECORD_FORMAT = 4
