// Turns a report into one password-protected file: { fileName, mimeType,
// fileBytes }. There is no unprotected export.
//   report:     { title, introLines, sections (for a PDF, see layOutReportPages),
//                 tableRows, tableHeadings? (for an archive) }
//   fileFormat: 'pdf' or 'archive'
//   baseName:   the file's name without its ending. It is not encrypted, so it
//               must say nothing personal.

import { escapeCellValueForCsv } from '../csv/escapeCellValueForCsv.js'
import { buildPasswordProtectedPdf } from './buildPasswordProtectedPdf.js'
import { buildPasswordProtectedZip } from './buildPasswordProtectedZip.js'
import { layOutReportPages } from './layOutReportPages.js'

const TABLE_HEADINGS = ['Date', 'Kind', 'Name', 'Value']

export async function createReportFile(report, fileFormat, password, baseName) {
  if (fileFormat === 'archive') {
    const tableText = [report.tableHeadings || TABLE_HEADINGS].concat(report.tableRows)
      .map((oneRow) => oneRow.map(escapeCellValueForCsv).join(',')).join('\r\n')
    return {
      fileName: baseName + '.zip',
      mimeType: 'application/zip',
      fileBytes: await buildPasswordProtectedZip(baseName + '.csv', new TextEncoder().encode('\ufeff' + tableText), password)
    }
  }
  return {
    fileName: baseName + '.pdf',
    mimeType: 'application/pdf',
    fileBytes: await buildPasswordProtectedPdf(layOutReportPages(report), password)
  }
}
