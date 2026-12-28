// Creates a user-owned cycle instance from the "Menstrual Cycle" preset.
// Cycles follow the topic paradigm: the user creates an instance, the app
// ships presets to start from. Default entry items: flow, spotting,
// menstrual cramp; ovulation test and cervical mucus are off.

import { loadMenstrualCyclePolicyRuleValuesById } from '../policy/loadMenstrualCyclePolicyRuleValuesById.js'

export function createMenstrualCycleFromPreset({ generateIdentifier, createdAtIsoTimestamp }) {
  return {
    id: generateIdentifier(),
    name: 'Period',
    createdFromPreset: 'Menstrual Cycle',
    createdAt: createdAtIsoTimestamp,
    entryScreenItems: [
      { item: 'flow', shown: true },
      { item: 'spotting', shown: true },
      { item: 'menstrualCramp', shown: true },
      { item: 'ovulationTest', shown: false },
      { item: 'cervicalMucus', shown: false }
    ],
    // 'fixed' | 'adapt' | 'logsOnly'; chosen in the setup wizard.
    timingMode: 'logsOnly',
    // null until the setup wizard is finished.
    setupAnswers: null,
    predictionsAreShown: true,
    ovulationEstimateIsShown: true,
    // How far past the last known period to predict.
    predictAheadDays: loadMenstrualCyclePolicyRuleValuesById('menstrual.prediction.daysAhead').days,
    // Start dates of predicted periods the user removed.
    removedPredictions: [],
    // Start dates close together that the user kept (see findCloseStartsToAskAbout).
    closeStartDatesKept: [],
    // Periods are their own records, found from logged flow or set by the user:
    // [{ startDate, endDate, startIsSetByUser, endIsSetByUser, isPredicted?,
    // isOutlier?, isConfirmedByUser?, enteredEndDate? }], oldest first.
    // isPredicted: nothing was logged, an estimate between two known ones.
    // isOutlier: the cycle leading up to it was an uncommon length and is left out of
    // calculations. isConfirmedByUser: the app found it, and the user said which
    // bleeding belongs to it. enteredEndDate: see keepPeriodsApart.
    // Symptoms never point to one.
    periods: [],
    // "I did not have a period", said about an estimate in a gap: from that day to
    // the next period, [{ startDate, endDate }]. "Not having periods" is an entry
    // of its own (see attachRecordedBreaks).
    breaks: [],
    // null: the default limits for what counts as a cycle, from policy.
    acceptedCycleLengths: null
  }
}
