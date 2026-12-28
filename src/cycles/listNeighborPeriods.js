// The known periods in pairs, each with the next one:
//   [{ earlierPeriod, laterPeriod, isNew: not next to each other in cycleBefore }]

export function listNeighborPeriods(cycleBefore, cycle) {
  const pairUp = ({ periods }) => {
    const knownPeriods = (periods || []).filter((onePeriod) => !onePeriod.isPredicted)
    return knownPeriods.slice(1).map((laterPeriod, periodIndex) => ({ earlierPeriod: knownPeriods[periodIndex], laterPeriod }))
  }
  const describePair = ({ earlierPeriod, laterPeriod }) => earlierPeriod.startDate + ' ' + laterPeriod.startDate
  const pairsBefore = new Set(pairUp(cycleBefore).map(describePair))
  return pairUp(cycle).map((onePair) => ({ ...onePair, isNew: !pairsBefore.has(describePair(onePair)) }))
}
