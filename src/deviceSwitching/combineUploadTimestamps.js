// The latest ten upload timestamps out of several lists, newest first. This device has
// everything that is in those uploads.

const KEPT_COUNT = 10

export function combineUploadTimestamps(...timestampLists) {
  return [...new Set(timestampLists.flat())].sort((oneTime, otherTime) => otherTime - oneTime).slice(0, KEPT_COUNT)
}
