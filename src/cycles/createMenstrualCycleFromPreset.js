// Creates a user-owned cycle instance from the "Menstrual Cycle" preset.
// Cycles follow the topic paradigm: the user creates an instance, the app
// ships presets to start from.

import { loadMenstrualCyclePolicyRuleValuesById } from '../policy/loadMenstrualCyclePolicyRuleValuesById.js'

export function createMenstrualCycleFromPreset({ generateIdentifier, createdAtIsoTimestamp }) {
  return {
    id: generateIdentifier(),
    name: 'Period',
    createdFromPreset: 'Menstrual Cycle',
    createdAt: createdAtIsoTimestamp,
    // 'fixed' | 'adapt' | 'logsOnly'; chosen in the setup wizard.
    timingMode: 'logsOnly',
    // null until the setup wizard is finished.
    setupAnswers: null,
    predictionsAreShown: true,
    ovulationEstimateIsShown: true,
    // After login the app opens on the calendar instead of Home.
    opensOnCalendar: true,
    // How far past the last known period to predict.
    predictAheadDays: loadMenstrualCyclePolicyRuleValuesById('menstrual.prediction.daysAhead').days,
    // The days the person marked as period days, one record for each unbroken range:
    // [{ startDate, endDate, startIsSetByUser, endIsSetByUser, isOutlier? }], oldest first.
    // endIsSetByUser is false for a start from setup. isOutlier: the cycle leading up to it
    // is left out of the averages. Symptoms never point to one.
    periods: [],
    // null: the default limits for what counts as a cycle, from policy.
    acceptedCycleLengths: null
  }
}
