// The first month in which something can be entered; only keeps the month arrow from going
// on forever. 'YYYY-MM-01'.

const EARLIEST_ENTRY_YEARS_AGO = 10

export function readEarliestEntryMonth(todayDate) {
  return (Number(todayDate.slice(0, 4)) - EARLIEST_ENTRY_YEARS_AGO) + todayDate.slice(4, 7) + '-01'
}
