// Turns a report (see buildCycleHistoryReport) into one password-protected file:
//   { fileName, mimeType, fileBytes }. fileFormat: 'pdf' or 'archive'.
// There is no unprotected export.

import { escapeCellValueForCsv } from '../csv/escapeCellValueForCsv.js'
import { buildPasswordProtectedPdf } from './buildPasswordProtectedPdf.js'
import { buildPasswordProtectedZip } from './buildPasswordProtectedZip.js'
import { layOutReportPages } from './layOutReportPages.js'

const TABLE_HEADINGS = ['Date', 'Kind', 'Name', 'Value']

export async function createCycleHistoryFile(report, fileFormat, password) {
  if (fileFormat === 'archive') {
    const tableText = [TABLE_HEADINGS].concat(report.tableRows).map((oneRow) => oneRow.map(escapeCellValueForCsv).join(',')).join('\r\n')
    return {
      fileName: 'report.zip',
      mimeType: 'application/zip',
      fileBytes: await buildPasswordProtectedZip('report.csv', new TextEncoder().encode('\ufeff' + tableText), password)
    }
  }
  return {
    fileName: 'report.pdf',
    mimeType: 'application/pdf',
    fileBytes: await buildPasswordProtectedPdf(layOutReportPages(report), password)
  }
}
