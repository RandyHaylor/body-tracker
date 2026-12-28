// All cycles of the user data: [{ cycle, isRemoved }]. One among the removed ones that
// only waits for the user's answer (waitsForAnswer, see mergeCycles.js) was not removed.

const readArrayOrEmpty = (maybeArray) => (Array.isArray(maybeArray) ? maybeArray : [])

export function listCyclesWithState({ userCycles, removedCycles }) {
  return readArrayOrEmpty(userCycles).map((cycle) => ({ cycle, isRemoved: false }))
    .concat(readArrayOrEmpty(removedCycles).map((cycle) => ({ cycle, isRemoved: !cycle.waitsForAnswer })))
}
