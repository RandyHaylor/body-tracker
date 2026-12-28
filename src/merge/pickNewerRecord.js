// Of two versions of one record, the one changed later. With exactly the same time
// the content decides, so that every device picks the same one. A period found by a
// merge has no change time and gives way.

export function pickNewerRecord(oneRecord, otherRecord) {
  const [oneTime, otherTime] = [oneRecord.changed || '', otherRecord.changed || '']
  if (oneTime !== otherTime) return oneTime > otherTime ? oneRecord : otherRecord
  return JSON.stringify(oneRecord) >= JSON.stringify(otherRecord) ? oneRecord : otherRecord
}
