// All deletion records of both sides, by ID. Two about the same record: the one that
// saw the later edit counts, then the later deletion. The former IDs of both are kept.
// Sorted, so that both devices end up with the same list.

const readRank = ({ lastEdit, deletedAt }) => lastEdit + ' ' + deletedAt

export function mergeDeletedRecords(oneList = [], otherList = []) {
  const deletionsById = new Map()
  for (const oneDeletion of oneList.concat(otherList)) {
    const formerDeletion = deletionsById.get(oneDeletion.id)
    const laterDeletion = !formerDeletion || readRank(oneDeletion) > readRank(formerDeletion) ? oneDeletion : formerDeletion
    const formerIds = [...new Set([...(formerDeletion?.formerIds || []), ...(oneDeletion.formerIds || [])])].sort()
    deletionsById.set(oneDeletion.id, formerIds.length > 0 ? { ...laterDeletion, formerIds } : laterDeletion)
  }
  return [...deletionsById.values()].sort((leftDeletion, rightDeletion) => (leftDeletion.id < rightDeletion.id ? -1 : 1))
}
