// What is wrong with a time, or with a start and an end, or null.
//   times: { startedAt: ISO, endedAt: ISO, or null or undefined without an end }
// Compares whole minutes, as they are shown.

const readMinute = (isoTimestamp) => Math.floor(new Date(isoTimestamp).getTime() / 60000)

export function describeTimesProblem({ startedAt, endedAt }, nowTimestamp) {
  const nowMinute = readMinute(nowTimestamp)
  if ([startedAt, endedAt].some((oneTime) => oneTime && readMinute(oneTime) > nowMinute)) return 'This time has not come yet.'
  if (endedAt && readMinute(endedAt) <= readMinute(startedAt)) return 'The end must be later than the start.'
  return null
}
