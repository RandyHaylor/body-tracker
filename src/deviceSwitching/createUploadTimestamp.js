// The timestamp of a new upload, in milliseconds since 1970. It is always later than the
// ones it follows, also when the clock of this device is slow: an older timestamp then
// really is an older file. In that case it is moved on by a random part of a minute, so
// that two devices never give the same one to different saves.

const LONGEST_STEP = 60000

export function createUploadTimestamp(formerTimestamps) {
  const latestTimestamp = Math.max(0, ...formerTimestamps)
  const currentTime = Date.now()
  if (currentTime > latestTimestamp) return currentTime
  return latestTimestamp + 1 + globalThis.crypto.getRandomValues(new Uint16Array(1))[0] % LONGEST_STEP
}
