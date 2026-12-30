// Lays a report out on Letter pages and returns one PDF content stream (text)
// per page. Built-in Helvetica only, so nothing has to be embedded.
//   report: { title, introLines: [text], sections: [{ heading,
//     graphLayout? (see layOutGraph), legendItems?: [{ itemName, color }],
//     noteText? (small, below the graph), rows: [{ left, right }] }
//     or { partHeading, startsNewPage? }: the heading of what follows] }
// Characters Helvetica's standard encoding lacks are shown as "?".

import { convertGraphLayoutToPdfCommands } from '../graphs/convertGraphLayoutToPdfCommands.js'
import { encodePdfText } from './encodePdfText.js'
import { measurePdfText } from './measurePdfText.js'

const PAGE_HEIGHT = 792
const MARGIN = 50
const TEXT_WIDTH = 612 - 2 * MARGIN
const LEFT_COLUMN_WIDTH = 150
const BODY_SIZE = 10
const LINE_HEIGHT = 14
const LEGEND_SQUARE_SIZE = 8
// The line breaks of a note stay.
const wrapText = (text, maximumWidth, fontSize) => String(text).split('\n').flatMap((oneLine) => wrapLine(oneLine, maximumWidth, fontSize))

function wrapLine(text, maximumWidth, fontSize) {
  const wrappedLines = []
  let currentLine = ''
  for (const oneWord of text.split(/\s+/).filter(Boolean)) {
    let remainingWord = oneWord
    const joinedLine = currentLine ? currentLine + ' ' + remainingWord : remainingWord
    if (measurePdfText(joinedLine, fontSize) <= maximumWidth) {
      currentLine = joinedLine
      continue
    }
    if (currentLine) wrappedLines.push(currentLine)
    while (measurePdfText(remainingWord, fontSize) > maximumWidth) {
      let fittingLength = remainingWord.length - 1
      while (fittingLength > 1 && measurePdfText(remainingWord.slice(0, fittingLength), fontSize) > maximumWidth) fittingLength -= 1
      wrappedLines.push(remainingWord.slice(0, fittingLength))
      remainingWord = remainingWord.slice(fittingLength)
    }
    currentLine = remainingWord
  }
  if (currentLine) wrappedLines.push(currentLine)
  return wrappedLines
}

export function layOutReportPages(report) {
  const pages = []
  let currentCommands = []
  let currentHeight = PAGE_HEIGHT - MARGIN

  function startNewPage() {
    if (currentCommands.length > 0) pages.push(currentCommands)
    currentCommands = []
    currentHeight = PAGE_HEIGHT - MARGIN
  }
  function reserveHeight(neededHeight) {
    if (currentHeight - neededHeight < MARGIN) startNewPage()
    currentHeight -= neededHeight
  }
  function writeText(text, horizontalPosition, fontName, fontSize) {
    currentCommands.push('BT /' + fontName + ' ' + fontSize + ' Tf ' + horizontalPosition + ' ' + currentHeight + ' Td ' + encodePdfText(text) + ' Tj ET')
  }

  function writeParagraph(text, fontSize, lineHeight) {
    for (const oneLine of wrapText(text, TEXT_WIDTH, fontSize)) {
      reserveHeight(lineHeight)
      writeText(oneLine, MARGIN, 'F1', fontSize)
    }
  }
  function writePartHeading({ partHeading, startsNewPage: isOnNewPage }) {
    if (isOnNewPage || currentHeight - 5 * LINE_HEIGHT < MARGIN) startNewPage()
    reserveHeight(isOnNewPage ? 16 : 34)
    writeText(partHeading, MARGIN, 'F2', 15)
    currentCommands.push('q 0.6 w 0.7 G ' + MARGIN + ' ' + (currentHeight - 5) + ' m ' + (MARGIN + TEXT_WIDTH) + ' ' + (currentHeight - 5) + ' l S Q')
    currentHeight -= 5
  }

  const measureGraph = (graphLayout) => graphLayout.height * TEXT_WIDTH / graphLayout.width + 10
  function drawGraph(graphLayout, legendItems) {
    const graphScale = TEXT_WIDTH / graphLayout.width
    const neededHeight = measureGraph(graphLayout)
    currentCommands.push(...convertGraphLayoutToPdfCommands(graphLayout, { left: MARGIN, top: currentHeight - 10, scale: graphScale }))
    reserveHeight(neededHeight)
    for (const { itemName, color } of legendItems) {
      reserveHeight(LINE_HEIGHT)
      const squareColor = [1, 3, 5].map((channelStart) => (parseInt(color.slice(channelStart, channelStart + 2), 16) / 255).toFixed(2)).join(' ')
      currentCommands.push('q ' + squareColor + ' rg ' + MARGIN + ' ' + currentHeight + ' ' + LEGEND_SQUARE_SIZE + ' ' + LEGEND_SQUARE_SIZE + ' re f Q')
      writeText(itemName, MARGIN + LEGEND_SQUARE_SIZE + 6, 'F1', BODY_SIZE)
    }
  }

  reserveHeight(20)
  writeText(report.title, MARGIN, 'F2', 18)
  for (const oneIntroLine of report.introLines) writeParagraph(oneIntroLine, BODY_SIZE, LINE_HEIGHT)
  for (const oneSection of report.sections) {
    if (oneSection.partHeading) {
      writePartHeading(oneSection)
      continue
    }
    // Never leaves a heading alone at the bottom of a page.
    const heightBelowHeading = oneSection.graphLayout ? measureGraph(oneSection.graphLayout) : 2 * LINE_HEIGHT
    if (currentHeight - LINE_HEIGHT - 12 - heightBelowHeading < MARGIN) startNewPage()
    if (oneSection.heading !== undefined) {
      reserveHeight(LINE_HEIGHT + 12)
      writeText(oneSection.heading, MARGIN, 'F2', 12)
    } else reserveHeight(4)
    if (oneSection.graphLayout) drawGraph(oneSection.graphLayout, oneSection.legendItems)
    if (oneSection.noteText) writeParagraph(oneSection.noteText, 8, 11)
    for (const { left, right } of oneSection.rows) {
      const leftLines = wrapText(left, LEFT_COLUMN_WIDTH - 10, BODY_SIZE)
      const rightLines = wrapText(right, TEXT_WIDTH - LEFT_COLUMN_WIDTH, BODY_SIZE)
      for (let lineIndex = 0; lineIndex < Math.max(leftLines.length, rightLines.length); lineIndex++) {
        reserveHeight(LINE_HEIGHT)
        if (leftLines[lineIndex]) writeText(leftLines[lineIndex], MARGIN, 'F1', BODY_SIZE)
        if (rightLines[lineIndex]) writeText(rightLines[lineIndex], MARGIN + LEFT_COLUMN_WIDTH, 'F1', BODY_SIZE)
      }
    }
  }
  startNewPage()
  return pages.map((pageCommands, pageIndex) => pageCommands.concat([
    'BT /F1 8 Tf ' + MARGIN + ' 30 Td ' + encodePdfText('Page ' + (pageIndex + 1) + ' of ' + pages.length) + ' Tj ET'
  ]).join('\n'))
}
