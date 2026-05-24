import { type ZodError } from "zod";
import { JournalSchema, JournalEntrySchema, type Journal, type JournalEntry } from "../schema/index.js";

export type ValidationResult<T> =
  | { ok: true; data: T }
  | { ok: false; errors: ZodError["errors"] };

export function validateJournal(raw: unknown): ValidationResult<Journal> {
  const result = JournalSchema.safeParse(raw);
  if (result.success) {
    return { ok: true, data: result.data };
  }
  return { ok: false, errors: result.error.errors };
}

export function validateEntry(raw: unknown): ValidationResult<JournalEntry> {
  const result = JournalEntrySchema.safeParse(raw);
  if (result.success) {
    return { ok: true, data: result.data };
  }
  return { ok: false, errors: result.error.errors };
}
