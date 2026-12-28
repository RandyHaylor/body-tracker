// The start dates of the cycles that count when phases are compared, as a Set.
// Left out: unfinished cycles, those the user left out, those before a break,
// and those beside start dates too close together.
//   cycleRounds: see listCycleRoundsFromPhases

export function listCountedCycleStartDates(cycleRounds) {
  return new Set(cycleRounds
    .filter((oneRound) => oneRound.endDate !== null && !oneRound.isLeftOut && !oneRound.isInterrupted && !oneRound.touchesCloseStart)
    .map((oneRound) => oneRound.startDate))
}
