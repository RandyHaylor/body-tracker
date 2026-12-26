// AUTHORIZED: multi-export config exception. This module intentionally exports
// two related named constants (the OAuth client ID and the single Drive scope)
// because they are co-immutable inputs to google.accounts.oauth2.initTokenClient
// and are always consumed together. Splitting them into separate files would
// fragment a single configuration concern without adding any isolation value.
// The client ID is a public identifier (not a secret) per docs/auth/scopes-and-client-id.md.

export const GOOGLE_OAUTH_CLIENT_ID =
  '720263617229-6p2d3of3b2etetr1fjhpn4hhvabbmbo2.apps.googleusercontent.com';

export const GOOGLE_OAUTH_DRIVE_FILE_SCOPE =
  'https://www.googleapis.com/auth/drive.file';
