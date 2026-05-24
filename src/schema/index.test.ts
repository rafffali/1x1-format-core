import { describe, it, expect } from "vitest";
import {
  JournalDeCoupleSchema,
  JournalMetadataSchema,
  JournalTimelineSchema,
  JournalPreferencesSchema,
  TimelineEventSchema,
} from "./index.js";

const baseMetadata = {
  journalId: "11111111-1111-1111-1111-111111111111",
  coupleId: "22222222-2222-2222-2222-222222222222",
  partner1Id: "33333333-3333-3333-3333-333333333333",
  partner2Id: "44444444-4444-4444-4444-444444444444",
  anniversaryDate: "2020-06-15",
  createdAt: "2020-06-15T00:00:00Z",
  updatedAt: "2024-01-01T00:00:00Z",
};

const baseEvent = {
  id: "55555555-5555-5555-5555-555555555555",
  kind: "memory" as const,
  title: "Premier voyage ensemble",
  occurredAt: "2021-08-10T12:00:00Z",
  authorId: "33333333-3333-3333-3333-333333333333",
  createdAt: "2021-08-10T20:00:00Z",
  updatedAt: "2021-08-10T20:00:00Z",
};

describe("JournalMetadataSchema", () => {
  it("parses valid metadata", () => {
    const result = JournalMetadataSchema.safeParse(baseMetadata);
    expect(result.success).toBe(true);
  });

  it("rejects invalid anniversary date format", () => {
    const result = JournalMetadataSchema.safeParse({
      ...baseMetadata,
      anniversaryDate: "15/06/2020",
    });
    expect(result.success).toBe(false);
  });

  it("defaults schemaVersion", () => {
    const result = JournalMetadataSchema.safeParse(baseMetadata);
    expect(result.success && result.data.schemaVersion).toBe("1x1-format-core@1");
  });

  it("accepts publicKeys", () => {
    const result = JournalMetadataSchema.safeParse({
      ...baseMetadata,
      publicKeys: [
        {
          keyId: "66666666-6666-6666-6666-666666666666",
          algorithm: "ECDH-P256",
          publicKeyBase64: "BASE64==",
          createdAt: "2024-01-01T00:00:00Z",
        },
      ],
    });
    expect(result.success).toBe(true);
  });
});

describe("TimelineEventSchema", () => {
  it("parses a valid event", () => {
    const result = TimelineEventSchema.safeParse(baseEvent);
    expect(result.success).toBe(true);
  });

  it("rejects unknown kind", () => {
    const result = TimelineEventSchema.safeParse({ ...baseEvent, kind: "unknown_kind" });
    expect(result.success).toBe(false);
  });

  it("defaults tags and attachments to empty arrays", () => {
    const result = TimelineEventSchema.safeParse(baseEvent);
    expect(result.success && result.data.tags).toEqual([]);
    expect(result.success && result.data.attachments).toEqual([]);
  });

  it("rejects title longer than 200 chars", () => {
    const result = TimelineEventSchema.safeParse({ ...baseEvent, title: "x".repeat(201) });
    expect(result.success).toBe(false);
  });
});

describe("JournalTimelineSchema", () => {
  it("defaults to empty events", () => {
    const result = JournalTimelineSchema.safeParse({});
    expect(result.success && result.data.events).toEqual([]);
  });

  it("accepts events array", () => {
    const result = JournalTimelineSchema.safeParse({ events: [baseEvent] });
    expect(result.success).toBe(true);
  });
});

describe("JournalPreferencesSchema", () => {
  it("parses empty preferences with defaults", () => {
    const result = JournalPreferencesSchema.safeParse({});
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.language).toBe("fr");
      expect(result.data.goals).toEqual([]);
      expect(result.data.wishList).toEqual([]);
    }
  });

  it("accepts a goal", () => {
    const result = JournalPreferencesSchema.safeParse({
      goals: [
        {
          id: "77777777-7777-7777-7777-777777777777",
          title: "Voyager au Japon",
          createdAt: "2024-01-01T00:00:00Z",
        },
      ],
    });
    expect(result.success).toBe(true);
  });

  it("accepts a theme", () => {
    const result = JournalPreferencesSchema.safeParse({
      theme: {
        id: "88888888-8888-8888-8888-888888888888",
        name: "Romantic Rose",
        primaryColor: "#FF6B6B",
        accentColor: "#FFC0CB",
      },
    });
    expect(result.success).toBe(true);
  });

  it("rejects invalid hex color", () => {
    const result = JournalPreferencesSchema.safeParse({
      theme: {
        id: "88888888-8888-8888-8888-888888888888",
        name: "Bad Theme",
        primaryColor: "red",
        accentColor: "#FFC0CB",
      },
    });
    expect(result.success).toBe(false);
  });
});

describe("JournalDeCoupleSchema", () => {
  it("parses a minimal valid journal", () => {
    const result = JournalDeCoupleSchema.safeParse({
      metadata: baseMetadata,
      timeline: {},
      preferences: {},
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.metadata.schemaVersion).toBe("1x1-format-core@1");
      expect(result.data.timeline.events).toEqual([]);
      expect(result.data.preferences.language).toBe("fr");
    }
  });

  it("rejects missing metadata", () => {
    const result = JournalDeCoupleSchema.safeParse({ timeline: {}, preferences: {} });
    expect(result.success).toBe(false);
  });

  it("rejects missing partner IDs in metadata", () => {
    const { partner1Id: _p1, ...noPartner1 } = baseMetadata;
    const result = JournalDeCoupleSchema.safeParse({
      metadata: noPartner1,
      timeline: {},
      preferences: {},
    });
    expect(result.success).toBe(false);
  });
});
