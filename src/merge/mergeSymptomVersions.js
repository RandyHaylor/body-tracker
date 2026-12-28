// Two versions of one entry of a cycle: the one changed later. Whether bleeding is part
// of a period counts separately (see noteChangesInCycleSymptoms.js).

import { pickNewerRecord } from './pickNewerRecord.js'
import { readLatestKeptAfter } from './readLatestKeptAfter.js'

const readRank = ({ notPartOfPeriodChanged = '', isNotPartOfPeriod }) => notPartOfPeriodChanged + ' ' + Boolean(isNotPartOfPeriod)

export function mergeSymptomVersions(oneSymptom, otherSymptom) {
  const { isNotPartOfPeriod: unusedMark, notPartOfPeriodChanged: unusedTime, ...newerFields } = pickNewerRecord(oneSymptom, otherSymptom)
  const { isNotPartOfPeriod, notPartOfPeriodChanged } = readRank(oneSymptom) >= readRank(otherSymptom) ? oneSymptom : otherSymptom
  return {
    ...newerFields,
    ...(isNotPartOfPeriod ? { isNotPartOfPeriod } : {}),
    ...(notPartOfPeriodChanged ? { notPartOfPeriodChanged } : {}),
    ...readLatestKeptAfter(oneSymptom, otherSymptom)
  }
}
