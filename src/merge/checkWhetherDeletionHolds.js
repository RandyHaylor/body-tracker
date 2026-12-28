// Whether a deletion removes this version of a record: only if the device that
// deleted it had seen this version, or a later one. An edit it never saw stays, and
// the user is asked (user, 2026-12-27).

export function checkWhetherDeletionHolds(deletion, record) {
  return Boolean(deletion) && record.changed <= deletion.lastEdit
}
