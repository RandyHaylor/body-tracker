// Labels for a time axis, at most maximumCount, on whole hours, days or months:
//   [{ time, label }]

const HOUR_STEPS = [1, 3, 6, 12]
const DAY_STEPS = [1, 2, 4, 7, 14]
const MONTH_STEPS = [1, 2, 3, 6, 12, 24, 60, 120]
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

const describeDay = (moment) => MONTH_NAMES[moment.getMonth()] + ' ' + moment.getDate()
const describeMonth = (moment) => MONTH_NAMES[moment.getMonth()] + ' ' + moment.getFullYear()
const describeHour = (moment) => (moment.getHours() === 0
  ? describeDay(moment)
  : (moment.getHours() % 12 || 12) + (moment.getHours() < 12 ? ' AM' : ' PM'))

// buildMoment(stepNumber): the date of that step, counted from the start.
function listTicks(startTime, endTime, maximumCount, buildMoment, describeMoment) {
  const ticks = []
  for (let stepNumber = 0; ticks.length <= maximumCount; stepNumber++) {
    const moment = buildMoment(stepNumber)
    if (moment.getTime() > endTime) return ticks
    if (moment.getTime() >= startTime) ticks.push({ time: moment.getTime(), label: describeMoment(moment) })
  }
  return null
}

export function calculateTimeTicks(startTime, endTime, maximumCount) {
  const firstMoment = new Date(startTime)
  const [firstYear, firstMonth, firstDay] = [firstMoment.getFullYear(), firstMoment.getMonth(), firstMoment.getDate()]
  const candidates = [
    ...HOUR_STEPS.map((stepHours) => [(stepNumber) => new Date(firstYear, firstMonth, firstDay, stepNumber * stepHours), describeHour]),
    ...DAY_STEPS.map((stepDays) => [(stepNumber) => new Date(firstYear, firstMonth, firstDay + stepNumber * stepDays), describeDay]),
    ...MONTH_STEPS.map((stepMonths) => [(stepNumber) => new Date(firstYear, stepNumber * stepMonths, 1), describeMonth])
  ]
  for (const [buildMoment, describeMoment] of candidates) {
    const ticks = listTicks(startTime, endTime, maximumCount, buildMoment, describeMoment)
    if (ticks) return ticks
  }
  return []
}
