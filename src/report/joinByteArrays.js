// Joins several byte arrays into one.

export function joinByteArrays(byteArrays) {
  const joinedBytes = new Uint8Array(byteArrays.reduce((lengthSum, oneArray) => lengthSum + oneArray.length, 0))
  let writePosition = 0
  for (const oneArray of byteArrays) {
    joinedBytes.set(oneArray, writePosition)
    writePosition += oneArray.length
  }
  return joinedBytes
}
