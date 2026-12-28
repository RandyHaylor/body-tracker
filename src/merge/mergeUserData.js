// The one merge: importing a file and today's sync use it. Two versions of a person's
// data become one, and it is the same whichever device merges:
//   - Records match by ID, and the newer change wins. A deletion removes what it had
//     seen; what it had not seen stays, for the user to decide (listOpenMergeQuestions).
//   - What the app works out itself is not merged, but worked out again.
//   deviceUserData: of this device. Everything that is not merged is taken from it,
//                   also the ID of the data.
// Returns { mergedData, report (see buildMergeReport.js) }.

import { workOutPeriodsAfterMerge } from '../cycles/workOutPeriodsAfterMerge.js'
import { logStep } from '../logging/logStep.js'
import { buildMergeReport } from './buildMergeReport.js'
import { fitReportedBreaksToPeriods } from './fitReportedBreaksToPeriods.js'
import { joinTopics } from './joinTopics.js'
import { mergeAppSettings } from './mergeAppSettings.js'
import { mergeCycles } from './mergeCycles.js'
import { mergeDeletedRecords } from './mergeDeletedRecords.js'
import { mergeTopicsAndEntries } from './mergeTopicsAndEntries.js'

// Twice: a reported period can end "Not having periods", which matters for what is
// found, and what is found can end "I did not have a period".
function workOutCycle(cycle, cycleEntries) {
  const fittedFields = fitReportedBreaksToPeriods(cycle, cycleEntries)
  const { periods, cycleEntries: workedOutEntries } = workOutPeriodsAfterMerge({ ...cycle, breaks: fittedFields.breaks }, fittedFields.cycleEntries)
  const { breaks, cycleEntries: changedEntries } = fitReportedBreaksToPeriods({ ...cycle, periods, breaks: fittedFields.breaks }, workedOutEntries)
  return { cycle: { ...cycle, periods, breaks }, cycleEntries: changedEntries }
}

export function mergeUserData(deviceUserData, otherUserData) {
  const joinedTopics = joinTopics(
    [deviceUserData, otherUserData], mergeDeletedRecords(deviceUserData.deletedRecords, otherUserData.deletedRecords)
  )
  const mergedCycles = mergeCycles(...joinedTopics.sides, joinedTopics.deletedRecords)
  let { cycleEntries } = mergedCycles
  const workOutCycles = (cycles) => cycles.map((oneCycle) => {
    const workedOut = workOutCycle(oneCycle, cycleEntries)
    cycleEntries = workedOut.cycleEntries
    return workedOut.cycle
  })
  const [userCycles, removedCycles] = [mergedCycles.userCycles, mergedCycles.removedCycles].map(workOutCycles)

  const mergedData = {
    ...deviceUserData,
    ...mergeTopicsAndEntries(joinedTopics),
    ...mergeAppSettings(deviceUserData, otherUserData),
    userCycles, removedCycles, cycleEntries,
    deletedRecords: mergedCycles.deletedRecords
  }
  const report = buildMergeReport(deviceUserData, mergedData)
  logStep('Merged', {
    'entries added': report.entriesAdded, 'entries changed': report.entriesChanged, 'entries deleted': report.entriesDeleted, 'topics added': report.addedTopics.length
  })
  return { mergedData, report }
}
