import Ajv from "ajv";
import addFormats from "ajv-formats";
import schema from "../../schema.json" assert { type: "json" };

const ajv = new Ajv({ allErrors: true });
addFormats(ajv);

const _validate = ajv.compile(schema);

export interface AjvValidationResult {
  valid: boolean;
  errors: Array<{ path: string; message: string }> | null;
}

/**
 * Validates any unknown value against the canonical JournalDeCouple JSON Schema
 * (schema.json) using AJV. Provides a second, independent validation path
 * alongside the Zod-based validators — ensuring schema.json and Zod schemas
 * remain in sync.
 */
export function validateWithSchema(data: unknown): AjvValidationResult {
  const valid = _validate(data) as boolean;
  if (valid) return { valid: true, errors: null };

  const errors = (_validate.errors ?? []).map((e) => ({
    path: e.instancePath || "/",
    message: e.message ?? "validation error",
  }));
  return { valid: false, errors };
}
