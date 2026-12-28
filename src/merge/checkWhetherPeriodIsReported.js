// Whether the user said something about a period: set a date, said that bleeding
// belongs to it, or marked its cycle as unusual. All others are found from logged flow
// or estimated, and are worked out again after a merge.

export function checkWhetherPeriodIsReported({ isPredicted, startIsSetByUser, endIsSetByUser, isConfirmedByUser, isOutlier }) {
  return !isPredicted && Boolean(startIsSetByUser || endIsSetByUser || isConfirmedByUser || isOutlier)
}
