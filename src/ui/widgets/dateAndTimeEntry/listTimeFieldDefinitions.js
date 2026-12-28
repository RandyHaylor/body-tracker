// The fields of the date and time panel, in the order they stand there. The hour
// has AM and PM if the user's phone writes times that way.
//
// Signature: listTimeFieldDefinitions({ readShownTime(): the ISO time on the fields })
// Returns [{ partName, rowName: 'date' or 'clock', accessibleName, isEndless,
//            readValueCount(), describeValue(valueIndex), describeValueInFull?(valueIndex),
//            readIndexOf(isoTimestamp),
//            readMovedPart(isoTimestamp, valueIndex): [partName, partNumber] for moveTimePart,
//            typing?(): what openNumberPopOver needs, and readPartNumber(typedNumber) }]

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const YEARS_TO_CHOOSE_BACK = 10
const HOURS_PER_HALF_DAY = 12
const HOURS_PER_DAY = 24
const MINUTES_PER_HOUR = 60
const writeTwoDigits = (anyNumber) => String(anyNumber).padStart(2, '0')

export function listTimeFieldDefinitions({ readShownTime }) {
  const usesHalfDays = Boolean(new Intl.DateTimeFormat(undefined, { hour: 'numeric' }).resolvedOptions().hour12)
  const currentYear = new Date().getFullYear()
  // Further back for an older entry.
  const readFirstYear = () => Math.min(currentYear - YEARS_TO_CHOOSE_BACK, new Date(readShownTime()).getFullYear())
  const readHalf = (isoTimestamp) => (new Date(isoTimestamp).getHours() >= HOURS_PER_HALF_DAY ? 1 : 0)
  // 12 comes before 1, on both halves of the day.
  const convertToHour = (hourOfHalf, halfNumber) => hourOfHalf % HOURS_PER_HALF_DAY + halfNumber * HOURS_PER_HALF_DAY

  const hourField = usesHalfDays ? {
    readValueCount: () => HOURS_PER_HALF_DAY,
    describeValue: (valueIndex) => String(valueIndex + 1),
    readIndexOf: (isoTimestamp) => (new Date(isoTimestamp).getHours() + HOURS_PER_HALF_DAY - 1) % HOURS_PER_HALF_DAY,
    readMovedPart: (isoTimestamp, valueIndex) => ['hour', convertToHour(valueIndex + 1, readHalf(isoTimestamp))],
    typing: () => ({
      lowestNumber: 1, highestNumber: HOURS_PER_HALF_DAY, problemText: 'Not an hour',
      readPartNumber: (typedNumber) => convertToHour(typedNumber, readHalf(readShownTime()))
    })
  } : {
    readValueCount: () => HOURS_PER_DAY,
    describeValue: writeTwoDigits,
    readIndexOf: (isoTimestamp) => new Date(isoTimestamp).getHours(),
    readMovedPart: (isoTimestamp, valueIndex) => ['hour', valueIndex],
    typing: () => ({ lowestNumber: 0, highestNumber: HOURS_PER_DAY - 1, problemText: 'Not an hour', readPartNumber: (typedNumber) => typedNumber })
  }

  const monthDefinition = {
    partName: 'month', rowName: 'date', accessibleName: 'Month', isEndless: true,
    readValueCount: () => MONTH_NAMES.length,
    describeValue: (valueIndex) => MONTH_NAMES[valueIndex].slice(0, 3),
    describeValueInFull: (valueIndex) => MONTH_NAMES[valueIndex],
    readIndexOf: (isoTimestamp) => new Date(isoTimestamp).getMonth(),
    readMovedPart: (isoTimestamp, valueIndex) => ['month', valueIndex]
  }
  const dayDefinition = {
    partName: 'day', rowName: 'date', accessibleName: 'Day', isEndless: true,
    readValueCount() {
      const shownTime = new Date(readShownTime())
      return new Date(shownTime.getFullYear(), shownTime.getMonth() + 1, 0).getDate()
    },
    describeValue: (valueIndex) => String(valueIndex + 1),
    readIndexOf: (isoTimestamp) => new Date(isoTimestamp).getDate() - 1,
    readMovedPart: (isoTimestamp, valueIndex) => ['day', valueIndex + 1]
  }
  const yearDefinition = {
    partName: 'year', rowName: 'date', accessibleName: 'Year', isEndless: false,
    readValueCount: () => currentYear - readFirstYear() + 1,
    describeValue: (valueIndex) => String(readFirstYear() + valueIndex),
    readIndexOf: (isoTimestamp) => new Date(isoTimestamp).getFullYear() - readFirstYear(),
    readMovedPart: (isoTimestamp, valueIndex) => ['year', readFirstYear() + valueIndex],
    typing: () => ({
      lowestNumber: readFirstYear(), highestNumber: currentYear, problemText: readFirstYear() + ' to ' + currentYear,
      readPartNumber: (typedNumber) => typedNumber
    })
  }
  const minuteDefinition = {
    partName: 'minute', rowName: 'clock', accessibleName: 'Minute', isEndless: true,
    readValueCount: () => MINUTES_PER_HOUR,
    describeValue: writeTwoDigits,
    readIndexOf: (isoTimestamp) => new Date(isoTimestamp).getMinutes(),
    readMovedPart: (isoTimestamp, valueIndex) => ['minute', valueIndex],
    typing: () => ({ lowestNumber: 0, highestNumber: MINUTES_PER_HOUR - 1, problemText: 'Not a minute', readPartNumber: (typedNumber) => typedNumber })
  }
  const halfDefinition = {
    partName: 'half', rowName: 'clock', accessibleName: 'AM or PM', isEndless: false,
    readValueCount: () => 2,
    describeValue: (valueIndex) => ['AM', 'PM'][valueIndex],
    readIndexOf: readHalf,
    readMovedPart: (isoTimestamp, valueIndex) => ['hour', convertToHour(new Date(isoTimestamp).getHours(), valueIndex)]
  }

  return [
    monthDefinition, dayDefinition, yearDefinition,
    { partName: 'hour', rowName: 'clock', accessibleName: 'Hour', isEndless: true, ...hourField }, minuteDefinition,
    ...(usesHalfDays ? [halfDefinition] : [])
  ]
}
