// Against which deletion the user decided to keep a record: the latest that either
// version knows. An answer given on one device counts on all of them.
// Returns { keptAfter }, or {} if there is none.

export function readLatestKeptAfter(oneRecord, otherRecord) {
  const keptAfter = [oneRecord.keptAfter, otherRecord.keptAfter].filter(Boolean).sort().at(-1)
  return keptAfter ? { keptAfter } : {}
}
