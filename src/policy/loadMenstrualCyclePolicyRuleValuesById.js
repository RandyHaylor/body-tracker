// Returns the `values` object of one Menstrual Cycle policy rule, by id.
// Cycle code reads every rule number through here, never as a literal, so
// all thresholds live in menstrualCycle.policy.json with cited sources.
// Unknown ids throw, so a typo can never silently become undefined.

import menstrualCyclePolicyJsonContents from './menstrualCycle.policy.json' with { type: 'json' }

export function loadMenstrualCyclePolicyRuleValuesById(policyRuleIdentifier) {
  const matchingPolicyRule = menstrualCyclePolicyJsonContents.rules.find(
    (onePolicyRule) => onePolicyRule.id === policyRuleIdentifier
  )
  if (!matchingPolicyRule) {
    throw new Error('Unknown menstrual cycle policy rule: ' + policyRuleIdentifier)
  }
  return matchingPolicyRule.values
}
