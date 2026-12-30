// The words shown for the parts of a cycle: the person's own ones, so that nobody who
// sees the screen knows what they mean (user, 2026-12-29), else the normal ones.
//   cycle.wordSwaps: { [wordName]: { text, isUsedOnReports } }, kept with the cycle,
//                    encrypted: the words can say something about a person's health
//   isForReport:     only the ones the person wants on exported reports
// Returns { spotting, period, flow, menstrualCramp, follicular, luteal, ovulation, and
//   menstrual (the phase) and notHavingPeriods, which follow the word for the period }.

import notHavingPeriods from '../policy/notHavingPeriods.json' with { type: 'json' }

const NORMAL_WORDS = {
  spotting: 'Spotting', period: 'Period', flow: 'Flow', menstrualCramp: 'Cramps', follicular: 'Follicular', luteal: 'Luteal', ovulation: 'Ovulation'
}

export function readCycleWords(cycle, { isForReport = false } = {}) {
  const wordSwaps = (cycle && cycle.wordSwaps) || {}
  const cycleWords = Object.fromEntries(Object.entries(NORMAL_WORDS).map(([wordName, normalWord]) => {
    const { text = '', isUsedOnReports = false } = wordSwaps[wordName] || {}
    return [wordName, text && (!isForReport || isUsedOnReports) ? text : normalWord]
  }))
  const hasOwnWord = cycleWords.period !== NORMAL_WORDS.period
  return {
    ...cycleWords,
    menstrual: hasOwnWord ? cycleWords.period : 'Menstrual',
    notHavingPeriods: hasOwnWord ? 'Not having ' + cycleWords.period : notHavingPeriods.label
  }
}
