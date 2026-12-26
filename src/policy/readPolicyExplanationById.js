// How the app got to something it shows, and the medical sources behind it:
//   { text, sources: [{ id, title, organization, url, quote }] }
// Text and sources come from menstrualCycle.policy.json and references.json;
// {ruleId.valueName} in the text is filled in from the rule. No sources: it
// comes from the user's own numbers, and the text says so.
// Sources with isShownInApp false are left out. Unknown ids throw.

import menstrualCyclePolicyJsonContents from './menstrualCycle.policy.json' with { type: 'json' }
import referencesJsonContents from './references.json' with { type: 'json' }
import { loadMenstrualCyclePolicyRuleValuesById } from './loadMenstrualCyclePolicyRuleValuesById.js'

export function readPolicyExplanationById(explanationId) {
  const explanation = menstrualCyclePolicyJsonContents.explanations.find((oneExplanation) => oneExplanation.id === explanationId)
  if (!explanation) throw new Error('Unknown policy explanation: ' + explanationId)
  return {
    text: explanation.text.replace(/\{([\w.]+)\.(\w+)\}/g, (placeholderText, ruleId, valueName) => (
      String(loadMenstrualCyclePolicyRuleValuesById(ruleId)[valueName])
    )),
    sources: explanation.referenceIds
      .map((oneId) => referencesJsonContents.references.find((oneReference) => oneReference.id === oneId))
      .filter((oneReference) => oneReference.isShownInApp !== false)
      .map(({ id, title, organization, url, quote }) => ({ id, title, organization, url, quote }))
  }
}
