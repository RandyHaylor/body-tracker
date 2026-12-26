// Port of v1 signOut() from src/persistence/googleDriveConnectionManager.ts.
//
// V1 QUIRK PRESERVED VERBATIM: this function is intentionally minimal.
// It does NOT revoke the access token with Google, and does NOT wipe the
// persisted tokens from IndexedDB. In v1, sign-out only nulled in-memory
// fields on the manager singleton; v2 has no such manager singleton, so
// this is effectively a no-op resolved Promise. See docs/auth/oauth-flow.md
// section 9 for the full audit notes on this behavior.

export async function signOutOfGoogleDriveSession() {
  // intentionally empty (v1 parity)
}
