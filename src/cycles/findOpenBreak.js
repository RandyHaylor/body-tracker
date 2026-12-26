// The break the user is in ("Not having periods"), { startDate, endDate: null },
// or null. It lasts until a period is confirmed or the user undoes it.

export function findOpenBreak(cycle) {
  return (cycle.breaks || []).find((oneBreak) => oneBreak.endDate === null) || null
}
