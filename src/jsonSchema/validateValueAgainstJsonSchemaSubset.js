// In-house JSON Schema validator covering only the keywords used by the v1
// EventConfigDefinition schema. Mirrors ajv 8 accept/reject outcomes and error
// message wording. NO external deps. Pure ES module.

function jsonTypeOf(value) {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'array';
  if (Number.isInteger(value)) return 'integer';
  return typeof value; // 'string' | 'number' | 'boolean' | 'object' | 'undefined'
}

function matchesSingleType(value, expected) {
  const actual = jsonTypeOf(value);
  if (expected === 'number') return actual === 'number' || actual === 'integer';
  if (expected === 'integer') return actual === 'integer';
  return actual === expected;
}

export function validateValueAgainstJsonSchemaSubset(value, schema, options = {}) {
  const rootSchema = options.rootSchema ?? schema;
  const errors = [];
  validateNode(value, schema, '', rootSchema, errors);
  return { valid: errors.length === 0, errors };
}

function validateNode(value, schema, instancePath, rootSchema, errors) {
  if (schema && typeof schema === 'object' && schema.$ref) {
    const resolved = resolveRef(schema.$ref, rootSchema);
    validateNode(value, resolved, instancePath, rootSchema, errors);
    return;
  }

  if (schema && schema.type !== undefined) {
    const allowedJsonTypes = Array.isArray(schema.type) ? schema.type : [schema.type];
    const matchesAtLeastOneAllowedType = allowedJsonTypes.some((singleAllowedType) => matchesSingleType(value, singleAllowedType));
    if (!matchesAtLeastOneAllowedType) {
      errors.push({
        instancePath,
        message: `must be ${allowedJsonTypes.join(',')}`,
      });
      return;
    }
  }

  if (schema && Array.isArray(schema.required) && jsonTypeOf(value) === 'object') {
    for (const requiredPropertyName of schema.required) {
      if (!Object.prototype.hasOwnProperty.call(value, requiredPropertyName)) {
        errors.push({
          instancePath,
          message: `must have required property '${requiredPropertyName}'`,
        });
      }
    }
  }

  if (schema && schema.additionalProperties === false && jsonTypeOf(value) === 'object') {
    const allowedPropertyNames = schema.properties ? Object.keys(schema.properties) : [];
    for (const presentPropertyName of Object.keys(value)) {
      if (!allowedPropertyNames.includes(presentPropertyName)) {
        errors.push({
          instancePath,
          message: 'must NOT have additional properties',
        });
        break;
      }
    }
  }

  if (schema && typeof schema.minLength === 'number' && typeof value === 'string') {
    if (value.length < schema.minLength) {
      errors.push({
        instancePath,
        message: `must NOT have fewer than ${schema.minLength} characters`,
      });
    }
  }

  if (schema && typeof schema.pattern === 'string' && typeof value === 'string') {
    const compiledPatternRegex = new RegExp(schema.pattern);
    if (!compiledPatternRegex.test(value)) {
      errors.push({
        instancePath,
        message: `must match pattern "${schema.pattern}"`,
      });
    }
  }

  if (schema && schema.items && jsonTypeOf(value) === 'array') {
    for (let i = 0; i < value.length; i++) {
      validateNode(
        value[i],
        schema.items,
        `${instancePath}/${i}`,
        rootSchema,
        errors
      );
    }
  }

  if (schema && schema.properties && jsonTypeOf(value) === 'object') {
    for (const definedPropertyName of Object.keys(schema.properties)) {
      if (Object.prototype.hasOwnProperty.call(value, definedPropertyName)) {
        validateNode(
          value[definedPropertyName],
          schema.properties[definedPropertyName],
          `${instancePath}/${escapeJsonPointerSegment(definedPropertyName)}`,
          rootSchema,
          errors
        );
      }
    }
  }
}

function escapeJsonPointerSegment(s) {
  return s.replace(/~/g, '~0').replace(/\//g, '~1');
}

function resolveRef(ref, rootSchema) {
  if (!ref.startsWith('#/')) {
    throw new Error(`Unsupported $ref (only intra-document refs allowed): ${ref}`);
  }
  const parts = ref.slice(2).split('/');
  let node = rootSchema;
  for (const part of parts) {
    node = node[decodeURIComponent(part.replace(/~1/g, '/').replace(/~0/g, '~'))];
  }
  return node;
}
