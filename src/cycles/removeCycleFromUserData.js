// Stops tracking a cycle. Its data is either cleared with it, or kept: the cycle
// moves to removedCycles as it is, and is used again if a cycle is tracked
// later. Returns the user data fields to replace.

export function removeCycleFromUserData(userData, cycleIdentifier, clearsData) {
  const { userCycles = [], removedCycles = [], cycleEntries = [] } = userData
  const isAnotherCycle = (oneCycle) => oneCycle.id !== cycleIdentifier
  return {
    userCycles: userCycles.filter(isAnotherCycle),
    removedCycles: removedCycles.filter(isAnotherCycle)
      .concat(clearsData ? [] : userCycles.filter((oneCycle) => oneCycle.id === cycleIdentifier)),
    cycleEntries: clearsData ? cycleEntries.filter((oneEntry) => oneEntry.cycleId !== cycleIdentifier) : cycleEntries
  }
}
