// Creates a user-owned cycle instance from the "Menstrual Cycle" preset.
// Cycles follow the topic paradigm: the user creates an instance, the app
// ships presets to start from. Default entry items: flow, spotting,
// menstrual cramp; ovulation test, cervical mucus and temperature are off.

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
      { item: 'cervicalMucus', shown: false },
      { item: 'temperature', shown: false }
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
    // Periods are their own records, found from logged flow or set by the user:
    // [{ startDate, endDate, startIsSetByUser, endIsSetByUser, isPredicted?,
    // isOutlier? }], oldest first. isPredicted: nothing was logged, but the next
    // period fits after it. isOutlier: the cycle leading up to it was an uncommon
    // length and is left out of calculations.
    // Symptoms never point to one.
    periods: [],
    // Bleeding the user said was not a period, in the same shape.
    notPeriods: [],
    // Times the user was not having periods: [{ startDate, endDate|null }].
    breaks: [],
    // null: the default limits for what counts as a cycle, from policy.
    acceptedCycleLengths: null
  }
}
