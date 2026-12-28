// For data that was restored from a backup or took the place of other data: returns a
// copy with a new random ID. Its former IDs are those of both, so that the user's
// other devices recognize it and ask before they follow.
//   replacedData: { dataId, formerDataIds } of the data it replaces, if there is any

export function giveDataNewId(userData, replacedData) {
  const formerDataIds = [replacedData, userData].flatMap((oneData) => [...(oneData?.formerDataIds || []), oneData?.dataId]).filter(Boolean)
  return { ...userData, dataId: globalThis.crypto.randomUUID(), formerDataIds: [...new Set(formerDataIds)] }
}
