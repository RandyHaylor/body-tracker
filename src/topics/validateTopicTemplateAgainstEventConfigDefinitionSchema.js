// Wraps the in-house JSON Schema subset validator with the v1
// EventConfigDefinition schema, returning v1-shaped error strings:
//   `<instancePath || '/'>: <message>`
import { validateValueAgainstJsonSchemaSubset } from '../jsonSchema/validateValueAgainstJsonSchemaSubset.js';
import eventConfigDefinitionSchema from '../schemas/eventConfigDefinition.schema.json' with { type: 'json' };

export function validateTopicTemplateAgainstEventConfigDefinitionSchema(value) {
  const { valid, errors } = validateValueAgainstJsonSchemaSubset(
    value,
    eventConfigDefinitionSchema
  );
  if (valid) {
    return { valid: true, errors: [] };
  }
  return {
    valid: false,
    errors: errors.map((e) => `${e.instancePath || '/'}: ${e.message}`),
  };
}
