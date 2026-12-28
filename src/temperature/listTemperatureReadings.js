// Every temperature in the topics' entries, oldest first, in one unit:
//   [{ topicId, topicName, timestamp, temperature }]
// A detail of an entry is a temperature if it has a unit.

import { readTopicEntryTimes } from '../topics/readTopicEntryTimes.js'
import { convertTemperature } from './convertTemperature.js'

export function listTemperatureReadings(userEntries, unit) {
  return userEntries
    .flatMap((oneEntry) => readTopicEntryTimes(oneEntry).details
      .filter((oneDetail) => oneDetail.unit)
      .map((oneDetail) => ({
        topicId: oneEntry.topicId, topicName: oneEntry.topicName, timestamp: oneDetail.startedAt, temperature: convertTemperature(oneDetail.numericValue, oneDetail.unit, unit)
      })))
    .sort((leftReading, rightReading) => new Date(leftReading.timestamp) - new Date(rightReading.timestamp))
}
