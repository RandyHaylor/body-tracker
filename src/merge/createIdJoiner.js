// Keeps track of IDs that stand for the same thing. The smallest one stays, so every
// device ends up with the same one.
// Returns { join(firstId, secondId), readPresentId(anyId),
//           listFormerIds(presentId): without an ID, all that are no longer used }.

export function createIdJoiner() {
  const presentIds = new Map()
  function readPresentId(anyId) {
    let presentId = anyId
    while (presentIds.has(presentId)) presentId = presentIds.get(presentId)
    return presentId
  }
  return {
    join(firstId, secondId) {
      const [keptId, goneId] = [readPresentId(firstId), readPresentId(secondId)].sort()
      if (keptId !== goneId) presentIds.set(goneId, keptId)
    },
    readPresentId,
    listFormerIds: (presentId) => [...presentIds.keys()].filter((formerId) => presentId === undefined || readPresentId(formerId) === presentId).sort()
  }
}
