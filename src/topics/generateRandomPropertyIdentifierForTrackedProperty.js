// Wraps crypto.randomUUID() to mint a fresh property identifier for
// each tracked property definition during topic-template flattening.
// Property IDs are assigned only at flatten-time and persist with the
// stored definition; nested template form has no IDs.

export function generateRandomPropertyIdentifierForTrackedProperty() {
  return globalThis.crypto.randomUUID()
}
