// The series on a graph that are not hidden, each with a name that says where
// it belongs: [{ ...series, fullName }]. 'Migraine: Pain', or just
// 'Temperature' where both have the same name.

export function listShownSeries(sources, hiddenSeriesIds) {
  return sources.flatMap(({ sourceName, series }) => series
    .filter((oneSeries) => !hiddenSeriesIds.has(oneSeries.seriesId))
    .map((oneSeries) => ({
      ...oneSeries, sourceName, fullName: oneSeries.seriesName === sourceName ? sourceName : sourceName + ': ' + oneSeries.seriesName
    })))
}
