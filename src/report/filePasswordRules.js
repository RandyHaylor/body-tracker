// What a password for an exported PDF or zip file needs. Both formats fix how a key is made
// from it, and their ways are fast to guess, unlike the app's own: so it is longer than an
// app passcode. 15 is what NIST SP 800-63B-4 asks for where a password is the only
// protection. It also asks not to require kinds of characters (user, 2026-12-30).

export const SHORTEST_FILE_PASSWORD = 15
