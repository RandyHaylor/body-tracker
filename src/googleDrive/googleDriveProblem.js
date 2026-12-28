// Thrown when a request to Google Drive did not work. Codes:
//   'noConnection'  no answer. The change can have been made all the same
//   'signInNeeded'  Google's access token ran out or was taken back
//   'storageFull'   no room left in the Google account
//   'missing'       there is no such file
//   'idIsUsed'      a file with this ID exists: an earlier try did arrive
//   'busy'          Google asks to try again later
//   'refused'       anything else

export class GoogleDriveProblem extends Error {
  constructor(code) {
    super('Google Drive: ' + code)
    this.name = 'GoogleDriveProblem'
    this.code = code
  }
}
