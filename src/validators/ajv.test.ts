import { describe, it, expect } from "vitest";
import { validateWithSchema } from "./ajv.js";
import basicCouple from "../__fixtures__/basic-couple.json";
import anniversaryEvent from "../__fixtures__/anniversary-event.json";
import invalidJournal from "../__fixtures__/invalid-journal.json";

// ── Valid fixtures pass AJV ────────────────────────────────────────────────

describe("AJV schema validation — valid fixtures", () => {
  it("basic-couple.json passes schema", () => {
    const result = validateWithSchema(basicCouple);
    expect(result.valid).toBe(true);
    expect(result.errors).toBeNull();
  });

  it("anniversary-event.json passes schema", () => {
    const result = validateWithSchema(anniversaryEvent);
    expect(result.valid).toBe(true);
    expect(result.errors).toBeNull();
  });
});

// ── Invalid fixture is rejected ────────────────────────────────────────────

describe("AJV schema validation — invalid fixture", () => {
  it("invalid-journal.json fails schema with errors", () => {
    const result = validateWithSchema(invalidJournal);
    expect(result.valid).toBe(false);
    expect(result.errors).not.toBeNull();
    expect(result.errors!.length).toBeGreaterThan(0);
  });
});

// ── Structural validation ──────────────────────────────────────────────────

describe("AJV schema validation — structural cases", () => {
  it("rejects null", () => {
    expect(validateWithSchema(null).valid).toBe(false);
  });

  it("rejects empty object", () => {
    expect(validateWithSchema({}).valid).toBe(false);
  });

  it("rejects missing required metadata fields", () => {
    const result = validateWithSchema({
      metadata: { journalId: "not-a-uuid" },
      timeline: { events: [] },
      preferences: {},
    });
    expect(result.valid).toBe(false);
    expect(result.errors!.some((e) => e.path.includes("metadata") || e.path === "/")).toBe(true);
  });

  it("accepts a minimal valid journal with required fields only", () => {
    const minimal = {
      metadata: {
        journalId: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
        coupleId: "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb",
        partner1Id: "cccccccc-cccc-cccc-cccc-cccccccccccc",
        partner2Id: "dddddddd-dddd-dddd-dddd-dddddddddddd",
        anniversaryDate: "2020-06-15",
        createdAt: "2020-06-15T12:00:00Z",
        updatedAt: "2024-01-01T00:00:00Z",
      },
      timeline: { events: [] },
      preferences: {},
    };
    const result = validateWithSchema(minimal);
    expect(result.valid).toBe(true);
  });

  it("rejects invalid anniversaryDate format", () => {
    const doc = {
      metadata: {
        journalId: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
        coupleId: "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb",
        partner1Id: "cccccccc-cccc-cccc-cccc-cccccccccccc",
        partner2Id: "dddddddd-dddd-dddd-dddd-dddddddddddd",
        anniversaryDate: "15/06/2020", // wrong format
        createdAt: "2020-06-15T12:00:00Z",
        updatedAt: "2024-01-01T00:00:00Z",
      },
      timeline: { events: [] },
      preferences: {},
    };
    const result = validateWithSchema(doc);
    expect(result.valid).toBe(false);
  });

  it("rejects extra properties on metadata (additionalProperties: false)", () => {
    const doc = {
      metadata: {
        journalId: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
        coupleId: "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb",
        partner1Id: "cccccccc-cccc-cccc-cccc-cccccccccccc",
        partner2Id: "dddddddd-dddd-dddd-dddd-dddddddddddd",
        anniversaryDate: "2020-06-15",
        createdAt: "2020-06-15T12:00:00Z",
        updatedAt: "2024-01-01T00:00:00Z",
        extraField: "should not be here",
      },
      timeline: { events: [] },
      preferences: {},
    };
    const result = validateWithSchema(doc);
    expect(result.valid).toBe(false);
  });
});
