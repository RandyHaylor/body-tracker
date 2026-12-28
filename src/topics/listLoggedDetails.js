// The details that entries have values for, each once with its latest name, by name:
//   [{ detailId, detailName, entryCount }]
//   latestEntriesFirst: entries of one topic, the latest first

export function listLoggedDetails(latestEntriesFirst) {
  const loggedDetailsById = new Map()
  for (const { details = [] } of latestEntriesFirst) {
    for (const [detailId, { detailName }] of new Map(details.map((oneDetail) => [oneDetail.detailId, oneDetail]))) {
      const loggedDetail = loggedDetailsById.get(detailId) || { detailId, detailName, entryCount: 0 }
      loggedDetailsById.set(detailId, { ...loggedDetail, entryCount: loggedDetail.entryCount + 1 })
    }
  }
  return [...loggedDetailsById.values()].sort((leftDetail, rightDetail) => leftDetail.detailName.localeCompare(rightDetail.detailName))
}
