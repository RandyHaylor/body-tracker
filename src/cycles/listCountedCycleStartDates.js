// The start dates of the cycles that count when phases are compared, as a Set.
// Left out: unfinished cycles, those the user left out, and those before a break.
//   cycleRounds: see listCycleRoundsFromPhases

export function listCountedCycleStartDates(cycleRounds) {
  return new Set(cycleRounds
    .filter((oneRound) => oneRound.endDate !== null && !oneRound.isLeftOut && !oneRound.isInterrupted)
    .map((oneRound) => oneRound.startDate))
}
