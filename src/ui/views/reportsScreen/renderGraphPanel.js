// The graphs: version 1's graph screen (EntryGraphScreen.vue) with all its
// controls, for one or more topics and the cycle at a time. Choices here are not
// saved, as in version 1.
//
// Dark or Light starts as the app looks at that moment (user, 2026-12-27).
//
// Signature: renderGraphPanel(rootElement, graphSources, eventCallbacks, deviceSpecificSettings)
//   graphSources:   see listGraphSources
//   eventCallbacks: { onExportRequested(graphState (see buildGraphReport)) }
// Returns a cleanup function.

import { readShownColorMode } from '../../../options/readShownColorMode.js'
import { assignSeriesColors } from '../../../graphs/assignSeriesColors.js'
import { renderColorPickerOverlay } from '../../widgets/colorPickerOverlay/renderColorPickerOverlay.js'
import { renderGraphView } from '../../widgets/graphView/renderGraphView.js'

const NOTHING_TO_SHOW_TEXT = 'No numeric entries yet. Add entries with numeric values to see graphs.'
const GRAPH_MODES = [['line', 'Line'], ['scatter', 'Scatter']]
const GRAPH_THEMES = [['dark', 'Dark'], ['light', 'Light']]
const LINE_CURVATURES = [['high', 'High'], ['med', 'Med'], ['low', 'Low'], ['none', 'None']]

export function renderGraphPanel(rootElement, graphSources, eventCallbacks, deviceSpecificSettings) {
  const ownerDocument = rootElement.ownerDocument
  const graphChoices = { graphMode: 'line', graphTheme: readShownColorMode(deviceSpecificSettings), lineCurvature: 'med' }
  let shownSourceIds = graphSources.slice(0, 1).map((oneSource) => oneSource.sourceId)
  let colorBySeriesId = {}
  // Only what the person entered at first (user, 2026-12-29).
  const hiddenSeriesIds = new Set(['cycle estimated phases'])
  let sourceListIsOpen = false
  let graphView = null

  function appendElement(containerElement, tagName, className, textContent) {
    const createdElement = ownerDocument.createElement(tagName)
    createdElement.className = className
    if (textContent !== undefined) createdElement.textContent = textContent
    if (tagName === 'button') createdElement.type = 'button'
    containerElement.appendChild(createdElement)
    return createdElement
  }

  const panelElement = appendElement(rootElement, 'div', 'bt-graph-panel')
  if (graphSources.length === 0) {
    appendElement(appendElement(panelElement, 'div', 'bt-graph-panel-section'), 'p', 'bt-graph-panel-note', NOTHING_TO_SHOW_TEXT)
    return () => panelElement.remove()
  }
  const controlsSection = appendElement(panelElement, 'div', 'bt-graph-panel-section')
  const sourcesElement = appendElement(controlsSection, 'div', 'bt-graph-panel-sources')
  const choicesElement = appendElement(controlsSection, 'div', 'bt-graph-panel-choices')
  const graphSection = appendElement(panelElement, 'div', 'bt-graph-panel-section bt-graph-panel-graph')
  const legendSection = appendElement(panelElement, 'div', 'bt-graph-panel-section')
  const exportButton = appendElement(panelElement, 'button', 'bt-themed-back-button', 'Export this graph')

  const listShownSources = () => shownSourceIds.map((shownId) => graphSources.find((oneSource) => oneSource.sourceId === shownId))
  const readGraphState = () => ({ sources: listShownSources(), hiddenSeriesIds, colorBySeriesId, ...graphChoices })
  exportButton.addEventListener('click', () => eventCallbacks.onExportRequested({ ...readGraphState(), view: graphView.readView() }))

  function changeShownSources(changedSourceIds) {
    shownSourceIds = changedSourceIds
    sourceListIsOpen = false
    colorBySeriesId = assignSeriesColors(listShownSources(), colorBySeriesId)
    rerenderSources()
    rerenderLegend()
    const hasGraph = shownSourceIds.length > 0
    graphSection.replaceChildren()
    if (graphView) graphView.removeGraphView()
    graphView = null
    legendSection.hidden = !hasGraph
    exportButton.hidden = !hasGraph
    if (hasGraph) graphView = renderGraphView(graphSection, readGraphState())
    else appendElement(graphSection, 'p', 'bt-graph-panel-note', 'Add something to see it here.')
  }

  function redrawGraph() {
    if (graphView) graphView.changeGraph(readGraphState())
  }

  function rerenderSources() {
    sourcesElement.replaceChildren()
    appendElement(sourcesElement, 'span', 'bt-graph-panel-label', 'On this graph')
    const chipRow = appendElement(sourcesElement, 'div', 'bt-graph-panel-chip-row')
    for (const { sourceId, sourceName } of listShownSources()) {
      const chipElement = appendElement(chipRow, 'span', 'bt-graph-panel-chip')
      appendElement(chipElement, 'span', 'bt-graph-panel-source', sourceName)
      const removeButton = appendElement(chipElement, 'button', 'bt-graph-panel-remove', '✕')
      removeButton.setAttribute('aria-label', 'Take ' + sourceName + ' off the graph')
      removeButton.addEventListener('click', () => changeShownSources(shownSourceIds.filter((otherId) => otherId !== sourceId)))
    }
    const otherSources = graphSources.filter((oneSource) => !shownSourceIds.includes(oneSource.sourceId))
    if (otherSources.length === 0) return
    const addButton = appendElement(chipRow, 'button', 'bt-graph-panel-chip bt-graph-panel-add', '+ Add')
    addButton.setAttribute('aria-expanded', String(sourceListIsOpen))
    addButton.addEventListener('click', function toggleSourceList() {
      sourceListIsOpen = !sourceListIsOpen
      rerenderSources()
    })
    if (!sourceListIsOpen) return
    const listElement = appendElement(sourcesElement, 'div', 'bt-graph-panel-source-list')
    for (const { sourceId, sourceName } of otherSources) {
      appendElement(listElement, 'button', 'bt-graph-panel-choice', sourceName)
        .addEventListener('click', () => changeShownSources(shownSourceIds.concat([sourceId])))
    }
  }

  function appendChoices(rowElement, choiceName, choices, isDisabled) {
    for (const [choiceValue, choiceLabel] of choices) {
      const choiceButton = appendElement(rowElement, 'button', 'bt-graph-panel-choice', choiceLabel)
      choiceButton.setAttribute('aria-pressed', String(graphChoices[choiceName] === choiceValue && !isDisabled))
      choiceButton.disabled = isDisabled
      choiceButton.addEventListener('click', function changeChoice() {
        graphChoices[choiceName] = choiceValue
        rerenderChoices()
        redrawGraph()
      })
    }
  }

  function rerenderChoices() {
    choicesElement.replaceChildren()
    const viewRow = appendElement(choicesElement, 'div', 'bt-graph-panel-choice-row')
    appendElement(viewRow, 'span', 'bt-graph-panel-label', 'View')
    appendChoices(viewRow, 'graphMode', GRAPH_MODES, false)
    appendElement(viewRow, 'span', 'bt-graph-panel-divider', '|')
    appendChoices(viewRow, 'graphTheme', GRAPH_THEMES, false)
    const curvatureRow = appendElement(choicesElement, 'div', 'bt-graph-panel-choice-row')
    appendElement(curvatureRow, 'span', 'bt-graph-panel-label', 'Curvature')
    appendChoices(curvatureRow, 'lineCurvature', LINE_CURVATURES, graphChoices.graphMode === 'scatter')
  }

  function chooseColor(seriesId) {
    const pickerHost = appendElement(rootElement, 'div', 'bt-graph-panel-color-picker-host')
    function closePicker() {
      removePicker()
      pickerHost.remove()
    }
    const removePicker = renderColorPickerOverlay(pickerHost, {}, {
      onColorSelected(chosenColor) {
        colorBySeriesId = { ...colorBySeriesId, [seriesId]: chosenColor.hex }
        closePicker()
        rerenderLegend()
        redrawGraph()
      },
      onCancelled: closePicker
    })
  }

  function rerenderLegend() {
    legendSection.replaceChildren()
    const legendTitle = appendElement(legendSection, 'p', 'bt-graph-panel-label', 'Show or hide ')
    appendElement(legendTitle, 'span', 'bt-graph-panel-hint', '(tap a name; tap a color to change it)')
    for (const { sourceId, sourceName, series, eventRanges, phases } of listShownSources()) {
      const groupElement = appendElement(legendSection, 'div', 'bt-graph-panel-legend-group')
      appendElement(groupElement, 'span', 'bt-graph-panel-legend-title', sourceName)
      const itemsElement = appendElement(groupElement, 'div', 'bt-graph-panel-legend-items')
      const legendItems = [
        ...phases.filter((onePhase) => !onePhase.isEstimated).slice(0, 1).map(({ bandName, color }) => ({ seriesId: 'cycle phases', itemName: bandName, swatchKind: 'color', fixedColor: color })),
        ...(phases.some((onePhase) => onePhase.isEstimated) ? [{ seriesId: 'cycle estimated phases', itemName: 'Estimated phases', swatchKind: 'phases' }] : []),
        ...series.map(({ seriesId, seriesName }) => ({ seriesId, itemName: seriesName, swatchKind: 'color' })),
        ...(eventRanges.length > 0 ? [{ seriesId: sourceId + ' event', itemName: sourceName + ' event', swatchKind: 'shading' }] : [])
      ]
      for (const { seriesId, itemName, swatchKind, fixedColor } of legendItems) {
        const isHidden = hiddenSeriesIds.has(seriesId)
        const itemElement = appendElement(itemsElement, 'span', 'bt-graph-panel-legend-item' + (isHidden ? ' bt-graph-panel-legend-item--hidden' : ''))
        const swatchElement = appendElement(itemElement, swatchKind === 'phases' || fixedColor ? 'span' : 'button', 'bt-graph-panel-swatch bt-graph-panel-swatch--' + swatchKind)
        if (fixedColor) swatchElement.style.setProperty('--swatch-color', fixedColor)
        else if (swatchKind !== 'phases') {
          swatchElement.style.setProperty('--swatch-color', colorBySeriesId[seriesId])
          swatchElement.setAttribute('aria-label', 'Change the color of ' + itemName)
          swatchElement.addEventListener('click', () => chooseColor(seriesId))
        }
        const nameButton = appendElement(itemElement, 'button', 'bt-graph-panel-legend-name', itemName)
        nameButton.setAttribute('aria-pressed', String(!isHidden))
        nameButton.addEventListener('click', function toggleSeries() {
          if (isHidden) hiddenSeriesIds.delete(seriesId)
          else hiddenSeriesIds.add(seriesId)
          rerenderLegend()
          redrawGraph()
        })
      }
    }
  }

  rerenderChoices()
  changeShownSources(shownSourceIds)

  return function cleanupGraphPanel() {
    if (graphView) graphView.removeGraphView()
    panelElement.remove()
  }
}
