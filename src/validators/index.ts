import { type ZodError } from "zod";
import {
  JournalDeCoupleSchema,
  JournalMetadataSchema,
  JournalTimelineSchema,
  JournalPreferencesSchema,
  TimelineEventSchema,
  type JournalDeCouple,
  type JournalMetadata,
  type JournalTimeline,
  type JournalPreferences,
  type TimelineEvent,
} from "../schema/index.js";

export type ValidationResult<T> =
  | { ok: true; data: T }
  | { ok: false; errors: ZodError["errors"] };

export function validateJournalDeCouple(raw: unknown): ValidationResult<JournalDeCouple> {
  const result = JournalDeCoupleSchema.safeParse(raw);
  if (result.success) return { ok: true, data: result.data };
  return { ok: false, errors: result.error.errors };
}

export function validateMetadata(raw: unknown): ValidationResult<JournalMetadata> {
  const result = JournalMetadataSchema.safeParse(raw);
  if (result.success) return { ok: true, data: result.data };
  return { ok: false, errors: result.error.errors };
}

export function validateTimeline(raw: unknown): ValidationResult<JournalTimeline> {
  const result = JournalTimelineSchema.safeParse(raw);
  if (result.success) return { ok: true, data: result.data };
  return { ok: false, errors: result.error.errors };
}

export function validatePreferences(raw: unknown): ValidationResult<JournalPreferences> {
  const result = JournalPreferencesSchema.safeParse(raw);
  if (result.success) return { ok: true, data: result.data };
  return { ok: false, errors: result.error.errors };
}

export function validateTimelineEvent(raw: unknown): ValidationResult<TimelineEvent> {
  const result = TimelineEventSchema.safeParse(raw);
  if (result.success) return { ok: true, data: result.data };
  return { ok: false, errors: result.error.errors };
}
