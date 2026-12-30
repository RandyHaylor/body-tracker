// The phases to show on a graph. The marked periods and what is only estimated are
// switched on and off apart ('cycle phases', 'cycle estimated phases').

export function listShownPhases(sources, hiddenSeriesIds) {
  return sources.flatMap((oneSource) => oneSource.phases)
    .filter(({ isEstimated }) => !hiddenSeriesIds.has(isEstimated ? 'cycle estimated phases' : 'cycle phases'))
}
