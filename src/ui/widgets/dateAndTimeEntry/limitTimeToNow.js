// A time that has not come yet becomes now.

export function limitTimeToNow(isoTimestamp, nowTimestamp) {
  return new Date(isoTimestamp) > new Date(nowTimestamp) ? nowTimestamp : isoTimestamp
}
