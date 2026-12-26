// Marks (or unmarks) a period as an outlier: the cycle leading up to it was an
// uncommon length and is left out of calculations. Returns the new periods.

export function markPeriodAsOutlier(periods, periodStartDate, isOutlier) {
  return periods.map((onePeriod) => {
    if (onePeriod.startDate !== periodStartDate) return onePeriod
    const { isOutlier: unusedFormerMark, ...otherFields } = onePeriod
    return isOutlier ? { ...otherFields, isOutlier: true } : otherFields
  })
}
