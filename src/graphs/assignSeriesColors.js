// A color for every line, mark and shading of these sources: { [seriesId]: hex }.
// What had a color keeps it; the others get the next one nothing here uses yet.
// The colors are version 1's, except its pink.

const SERIES_COLORS = ['#4FC3F7', '#81C784', '#FFB74D', '#9FA8DA', '#CE93D8', '#4DB6AC', '#FFD54F', '#FF8A65']
const SHADING_COLOR = '#d43232'
const STANDARD_COLORS = { 'cycle flow': '#e0605c', 'cycle spotting': '#e8a09e' }

export function assignSeriesColors(sources, formerColors) {
  const colorBySeriesId = { ...formerColors }
  const usedColors = sources.flatMap((oneSource) => oneSource.series)
    .map((oneSeries) => formerColors[oneSeries.seriesId]).filter(Boolean)
  for (const { sourceId, series } of sources) {
    const shadingId = sourceId + ' event'
    if (!colorBySeriesId[shadingId]) colorBySeriesId[shadingId] = SHADING_COLOR
    for (const { seriesId, color } of series) {
      if (colorBySeriesId[seriesId]) continue
      const nextColor = color || STANDARD_COLORS[seriesId] || SERIES_COLORS.find((oneColor) => !usedColors.includes(oneColor))
        || SERIES_COLORS[usedColors.length % SERIES_COLORS.length]
      colorBySeriesId[seriesId] = nextColor
      usedColors.push(nextColor)
    }
  }
  return colorBySeriesId
}
