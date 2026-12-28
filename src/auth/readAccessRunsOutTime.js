// When the access that Google just gave runs out, in milliseconds since 1970: Google
// sends the seconds with it (expires_in). Null if it did not.

export function readAccessRunsOutTime(tokenResponse) {
  const secondsLeft = Number(tokenResponse.expires_in)
  return secondsLeft > 0 ? Date.now() + secondsLeft * 1000 : null
}
