// 'average 4.7 from 3 entries'. An average is never shown without how many entries
// it comes from.

export function describeAverage({ averageValue, entryCount }) {
  return 'average ' + averageValue + ' from ' + entryCount + (entryCount === 1 ? ' entry' : ' entries')
}
