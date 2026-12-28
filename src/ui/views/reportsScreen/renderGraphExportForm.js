// "Export this graph": as a picture, as data, or both, in a password-protected file.
//
// Signature: renderGraphExportForm(parentElement, graphState, eventCallbacks)
//   graphState:     see buildGraphReport; and actionBar, for Create file
//   eventCallbacks: { onFileReady(file), checkWhetherIsAppPasscode(password) }
// Returns a cleanup function.

import { buildGraphReport } from '../../../report/buildGraphReport.js'
import { createReportFile } from '../../../report/createReportFile.js'
import { renderProtectedFileForm } from '../../widgets/protectedFileForm/renderProtectedFileForm.js'

const CONTENT_CHOICES = [
  { choiceName: 'picture', label: 'Picture', helpText: 'The graph as you see it, in a PDF.' },
  { choiceName: 'data', label: 'Data', helpText: 'The numbers behind it, as a table in an encrypted zip file. On Windows it needs a program like 7-Zip.' },
  { choiceName: 'both', label: 'Both', helpText: 'A PDF with the graph, and the numbers below it.' }
]

export function renderGraphExportForm(parentElement, graphState, eventCallbacks) {
  const [topicsLine, datesLine] = buildGraphReport(graphState, 'data').introLines
  const headerCard = parentElement.ownerDocument.createElement('div')
  headerCard.className = 'bt-cycle-overview-card'
  parentElement.appendChild(headerCard)
  for (const [tagName, className, lineText] of [
    ['h3', 'bt-cycle-overview-day-title', 'Export this graph'], ['p', 'bt-cycle-overview-note', topicsLine], ['p', 'bt-cycle-overview-note', datesLine]
  ]) {
    const lineElement = parentElement.ownerDocument.createElement(tagName)
    lineElement.className = className
    lineElement.textContent = lineText
    headerCard.appendChild(lineElement)
  }
  const cleanupFileForm = renderProtectedFileForm(parentElement, {
    titleText: 'What to export', choices: CONTENT_CHOICES, firstChoiceName: 'both', buttonText: 'Create file', actionBar: graphState.actionBar, passwordPlaceholder: 'Password for this file',
    createdText: 'File created. If you share it, give the password separately, never in the same email.'
  }, {
    findProblem: () => null,
    createFile: (contentKind, password) => createReportFile(
      buildGraphReport(graphState, contentKind), contentKind === 'data' ? 'archive' : 'pdf', password, 'graph'
    ),
    onFileReady: (createdFile) => eventCallbacks.onFileReady(createdFile),
    checkWhetherIsAppPasscode: eventCallbacks.checkWhetherIsAppPasscode
  })
  return function cleanupGraphExportForm() {
    cleanupFileForm()
    headerCard.remove()
  }
}
