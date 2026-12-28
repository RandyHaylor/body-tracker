// The readable fields of an encrypted record as one text, always in the same order.
// It goes into the encryption: if one of them is changed, the record does not open.
// The IV is not in it, because AES-GCM protects that itself.

export function writeProtectedPartOfRecord({ format, dataId, formerDataIds, keyDerivation, salt }) {
  const { algorithm, version, memoryKiB, iterations, parallelism } = keyDerivation
  return JSON.stringify([format, dataId, formerDataIds, [algorithm, version, memoryKiB, iterations, parallelism], salt])
}
