// Whether two versions of the user data hold the same, no matter in which order their
// lists are and when they were stored. Only a difference is worth a save on Google
// Drive: otherwise two devices would answer each other's saves forever.

import { writeInFixedOrder } from '../merge/writeInFixedOrder.js'

function sortLists(value) {
  if (Array.isArray(value)) {
    return value.map((oneItem) => writeInFixedOrder(sortLists(oneItem))).sort()
  }
  if (value === null || typeof value !== 'object') return value
  return Object.fromEntries(Object.entries(value).map(([fieldName, fieldValue]) => [fieldName, sortLists(fieldValue)]))
}

function writeContent(userData) {
  const { lastChangedTimestamp, dataId, formerDataIds, ...content } = userData
  return writeInFixedOrder(sortLists(content))
}

export function checkWhetherContentIsSame(oneUserData, otherUserData) {
  return writeContent(oneUserData) === writeContent(otherUserData)
}
