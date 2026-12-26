// Runs read-change-write work on the stored user data one task at a time, in
// call order. Saves and background Drive merges both go through here, so
// neither can overwrite the other's result. Resolves or rejects with the
// task's own outcome; a failed task does not block later ones. A task must
// not call this function itself (it would wait for itself forever).

let previousTaskSettled = Promise.resolve()

export function runUserDataStorageTaskExclusively(storageTask) {
  const taskOutcome = previousTaskSettled.then(storageTask)
  previousTaskSettled = taskOutcome.catch(function ignoreFailureForNextTask() {})
  return taskOutcome
}
