// What is wrong with a detail of a topic, or null. Entries know a detail only by
// its name, so two of the same name could not be told apart.
//   otherDetails: the topic's other details

export function describeTopicDetailProblem({ name, enabledFields }, otherDetails) {
  if (!name) return 'Enter a name.'
  if (otherDetails.some((oneDetail) => oneDetail.name === name)) return `This topic already has a detail called ${name}.`
  if (!enabledFields.numeric.enabled && !enabledFields.text.enabled) return 'Enable at least one data type: numeric or text'
  return null
}
