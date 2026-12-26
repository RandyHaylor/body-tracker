// Lays a report out on Letter pages and returns one PDF content stream (text)
// per page. Built-in Helvetica only, so nothing has to be embedded.
//   report: { title, introLines: [text], sections: [{ heading, rows: [{ left, right }] }] }
// Characters Helvetica's standard encoding lacks are shown as "?".

const PAGE_HEIGHT = 792
const MARGIN = 50
const TEXT_WIDTH = 612 - 2 * MARGIN
const LEFT_COLUMN_WIDTH = 150
const BODY_SIZE = 10
const LINE_HEIGHT = 14
// Helvetica's character widths for codes 32 to 126, in 1/1000 of the size.
const CHARACTER_WIDTHS = [
  278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278,
  584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944,
  667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500,
  278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584
]
const WIDEST_CHARACTER = 1015
// Characters the encoding keeps at codes 128 to 159.
const SPECIAL_CHARACTER_CODES = {
  '€': 128, '…': 133, '‘': 145, '’': 146, '“': 147, '”': 148, '•': 149, '–': 150, '—': 151
}

function encodeCharacter(character) {
  const characterCode = SPECIAL_CHARACTER_CODES[character] || character.codePointAt(0)
  const isKnown = SPECIAL_CHARACTER_CODES[character] || (characterCode >= 32 && characterCode < 127) || (characterCode >= 160 && characterCode < 256)
  return isKnown ? characterCode : '?'.charCodeAt(0)
}

function measureText(text, fontSize) {
  return Array.from(text).reduce(
    (widthSum, oneCharacter) => widthSum + (CHARACTER_WIDTHS[encodeCharacter(oneCharacter) - 32] || WIDEST_CHARACTER), 0
  ) * fontSize / 1000
}

function wrapText(text, maximumWidth, fontSize) {
  const wrappedLines = []
  let currentLine = ''
  for (const oneWord of String(text).split(/\s+/).filter(Boolean)) {
    let remainingWord = oneWord
    const joinedLine = currentLine ? currentLine + ' ' + remainingWord : remainingWord
    if (measureText(joinedLine, fontSize) <= maximumWidth) {
      currentLine = joinedLine
      continue
    }
    if (currentLine) wrappedLines.push(currentLine)
    while (measureText(remainingWord, fontSize) > maximumWidth) {
      let fittingLength = remainingWord.length - 1
      while (fittingLength > 1 && measureText(remainingWord.slice(0, fittingLength), fontSize) > maximumWidth) fittingLength -= 1
      wrappedLines.push(remainingWord.slice(0, fittingLength))
      remainingWord = remainingWord.slice(fittingLength)
    }
    currentLine = remainingWord
  }
  if (currentLine) wrappedLines.push(currentLine)
  return wrappedLines
}

// Hexadecimal text needs no escaping, whatever the user typed.
function encodeAsHexText(text) {
  return '<' + Array.from(text).map((oneCharacter) => encodeCharacter(oneCharacter).toString(16).padStart(2, '0')).join('') + '>'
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
    currentCommands.push('BT /' + fontName + ' ' + fontSize + ' Tf ' + horizontalPosition + ' ' + currentHeight + ' Td ' + encodeAsHexText(text) + ' Tj ET')
  }

  reserveHeight(20)
  writeText(report.title, MARGIN, 'F2', 18)
  for (const oneIntroLine of report.introLines) {
    for (const oneLine of wrapText(oneIntroLine, TEXT_WIDTH, BODY_SIZE)) {
      reserveHeight(LINE_HEIGHT)
      writeText(oneLine, MARGIN, 'F1', BODY_SIZE)
    }
  }
  for (const oneSection of report.sections) {
    // Never leaves a heading alone at the bottom of a page.
    if (currentHeight - 3 * LINE_HEIGHT - 12 < MARGIN) startNewPage()
    reserveHeight(LINE_HEIGHT + 12)
    writeText(oneSection.heading, MARGIN, 'F2', 12)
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
    'BT /F1 8 Tf ' + MARGIN + ' 30 Td ' + encodeAsHexText('Page ' + (pageIndex + 1) + ' of ' + pages.length) + ' Tj ET'
  ]).join('\n'))
}
