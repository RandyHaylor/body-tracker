// Runs a task under a lock of the browser. Resolves to { isGranted: false } if the
// lock is not free in time, else to { isGranted: true, taskResult }.

export async function requestLockWithinTime(lockName, waitMilliseconds, lockedTask) {
  const waitController = new AbortController()
  const waitTimer = setTimeout(() => waitController.abort(), waitMilliseconds)
  let isGranted = false
  try {
    const taskResult = await navigator.locks.request(lockName, { signal: waitController.signal }, () => {
      isGranted = true
      clearTimeout(waitTimer)
      return lockedTask()
    })
    return { isGranted, taskResult }
  } catch (lockError) {
    if (isGranted || !waitController.signal.aborted) throw lockError
    return { isGranted }
  }
}
