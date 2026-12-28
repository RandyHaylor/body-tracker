// The symptoms of an entry whose time range is turned off: without times of their
// own. Exact duplicates become one; whatever differs stays (user, 2026-12-27).

export function removeDetailTimes(details) {
  const detailsByContent = new Map()
  for (const { detailId, detailName, numericValue, textValue, unit } of details) {
    // Leaves out what is undefined.
    const contentText = JSON.stringify({ detailId, detailName, numericValue, textValue, unit })
    if (!detailsByContent.has(contentText)) detailsByContent.set(contentText, JSON.parse(contentText))
  }
  return [...detailsByContent.values()]
}
