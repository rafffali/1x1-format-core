import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  validateJournalDeCouple,
  validateMetadata,
  validateTimeline,
  validatePreferences,
  validateTimelineEvent,
} from "./index.js";
import {
  JournalDeCoupleSchema,
  JournalMetadataSchema,
  TimelineEventSchema,
} from "../schema/index.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const fixture = (name: string) =>
  JSON.parse(readFileSync(resolve(__dirname, "../__fixtures__", name), "utf8")) as unknown;

// ── validateJournalDeCouple ────────────────────────────────────────────────

describe("validateJournalDeCouple", () => {
  it("returns ok:true for basic-couple fixture", () => {
    const result = validateJournalDeCouple(fixture("basic-couple.json"));
    expect(result.ok).toBe(true);
  });

  it("returns ok:true for anniversary-event fixture", () => {
    const result = validateJournalDeCouple(fixture("anniversary-event.json"));
    expect(result.ok).toBe(true);
  });

  it("returns ok:true for timeline-100-events fixture", () => {
    const result = validateJournalDeCouple(fixture("timeline-100-events.json"));
    expect(result.ok).toBe(true);
  });

  it("returns ok:false for invalid-journal fixture", () => {
    const result = validateJournalDeCouple(fixture("invalid-journal.json"));
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.length).toBeGreaterThan(0);
    }
  });

  it("returns ok:false for null input", () => {
    const result = validateJournalDeCouple(null);
    expect(result.ok).toBe(false);
  });

  it("returns ok:false for empty object", () => {
    const result = validateJournalDeCouple({});
    expect(result.ok).toBe(false);
  });

  it("returns ok:false for string input", () => {
    const result = validateJournalDeCouple("not an object");
    expect(result.ok).toBe(false);
  });
});

// ── validateMetadata – extended invalid cases ──────────────────────────────

describe("validateMetadata – invalid cases", () => {
  const validMeta = {
    journalId: "11111111-1111-1111-1111-111111111111",
    coupleId: "22222222-2222-2222-2222-222222222222",
    partner1Id: "33333333-3333-3333-3333-333333333333",
    partner2Id: "44444444-4444-4444-4444-444444444444",
    anniversaryDate: "2020-06-15",
    createdAt: "2020-06-15T00:00:00Z",
    updatedAt: "2024-01-01T00:00:00Z",
  };

  it("rejects non-UUID journalId", () => {
    const r = validateMetadata({ ...validMeta, journalId: "not-a-uuid" });
    expect(r.ok).toBe(false);
  });

  it("rejects missing coupleId", () => {
    const { coupleId: _, ...rest } = validMeta;
    const r = validateMetadata(rest);
    expect(r.ok).toBe(false);
  });

  it("rejects anniversaryDate with slashes", () => {
    const r = validateMetadata({ ...validMeta, anniversaryDate: "15/06/2020" });
    expect(r.ok).toBe(false);
  });

  it("rejects anniversaryDate with time component", () => {
    const r = validateMetadata({ ...validMeta, anniversaryDate: "2020-06-15T00:00:00Z" });
    expect(r.ok).toBe(false);
  });

  it("rejects invalid datetime for createdAt", () => {
    const r = validateMetadata({ ...validMeta, createdAt: "not-a-date" });
    expect(r.ok).toBe(false);
  });

  it("rejects publicKeys exceeding 10", () => {
    const key = {
      keyId: "66666666-6666-6666-6666-666666666666",
      algorithm: "ECDH-P256" as const,
      publicKeyBase64: "BASE64==",
      createdAt: "2024-01-01T00:00:00Z",
    };
    const r = validateMetadata({ ...validMeta, publicKeys: Array(11).fill(key) });
    expect(r.ok).toBe(false);
  });

  it("rejects unknown algorithm in publicKeys", () => {
    const r = validateMetadata({
      ...validMeta,
      publicKeys: [
        {
          keyId: "66666666-6666-6666-6666-666666666666",
          algorithm: "RSA-2048",
          publicKeyBase64: "BASE64==",
          createdAt: "2024-01-01T00:00:00Z",
        },
      ],
    });
    expect(r.ok).toBe(false);
  });
});

// ── validateTimeline – extended cases ─────────────────────────────────────

describe("validateTimeline – invalid cases", () => {
  const validEvent = {
    id: "55555555-5555-5555-5555-555555555555",
    kind: "memory" as const,
    title: "Un souvenir",
    occurredAt: "2021-08-10T12:00:00Z",
    authorId: "33333333-3333-3333-3333-333333333333",
    createdAt: "2021-08-10T20:00:00Z",
    updatedAt: "2021-08-10T20:00:00Z",
  };

  it("rejects event with empty title", () => {
    const r = validateTimeline({ events: [{ ...validEvent, title: "" }] });
    expect(r.ok).toBe(false);
  });

  it("rejects event with title over 200 chars", () => {
    const r = validateTimeline({ events: [{ ...validEvent, title: "x".repeat(201) }] });
    expect(r.ok).toBe(false);
  });

  it("rejects invalid mood value", () => {
    const r = validateTimeline({ events: [{ ...validEvent, mood: "euphoric" }] });
    expect(r.ok).toBe(false);
  });

  it("rejects lat out of range", () => {
    const r = validateTimeline({
      events: [{ ...validEvent, location: { name: "Somewhere", lat: 91, lng: 0 } }],
    });
    expect(r.ok).toBe(false);
  });

  it("rejects lng out of range", () => {
    const r = validateTimeline({
      events: [{ ...validEvent, location: { name: "Somewhere", lat: 0, lng: 181 } }],
    });
    expect(r.ok).toBe(false);
  });

  it("rejects tags array exceeding 20 items", () => {
    const r = validateTimeline({
      events: [{ ...validEvent, tags: Array(21).fill("tag") }],
    });
    expect(r.ok).toBe(false);
  });

  it("rejects tag longer than 64 chars", () => {
    const r = validateTimeline({
      events: [{ ...validEvent, tags: ["x".repeat(65)] }],
    });
    expect(r.ok).toBe(false);
  });

  it("rejects attachments exceeding 10 items", () => {
    const attachment = {
      id: "77777777-7777-7777-7777-777777777777",
      type: "image" as const,
      mimeType: "image/jpeg",
      size: 1024,
      checksum: "sha256:" + "a".repeat(64),
      createdAt: "2021-08-10T20:00:00Z",
    };
    const r = validateTimeline({
      events: [{ ...validEvent, attachments: Array(11).fill(attachment) }],
    });
    expect(r.ok).toBe(false);
  });

  it("rejects invalid checksum format", () => {
    const r = validateTimeline({
      events: [
        {
          ...validEvent,
          attachments: [
            {
              id: "77777777-7777-7777-7777-777777777777",
              type: "image",
              mimeType: "image/jpeg",
              size: 1024,
              checksum: "md5:abc123",
              createdAt: "2021-08-10T20:00:00Z",
            },
          ],
        },
      ],
    });
    expect(r.ok).toBe(false);
  });
});

// ── validatePreferences – extended cases ──────────────────────────────────

describe("validatePreferences – invalid cases", () => {
  it("rejects language that is not 2 chars", () => {
    const r = validatePreferences({ language: "fra" });
    expect(r.ok).toBe(false);
  });

  it("rejects goal with status not in enum", () => {
    const r = validatePreferences({
      goals: [
        {
          id: "77777777-7777-7777-7777-777777777777",
          title: "A goal",
          status: "pending",
          createdAt: "2024-01-01T00:00:00Z",
        },
      ],
    });
    expect(r.ok).toBe(false);
  });

  it("rejects goal with targetDate in wrong format", () => {
    const r = validatePreferences({
      goals: [
        {
          id: "77777777-7777-7777-7777-777777777777",
          title: "A goal",
          targetDate: "01/01/2026",
          createdAt: "2024-01-01T00:00:00Z",
        },
      ],
    });
    expect(r.ok).toBe(false);
  });

  it("rejects theme with invalid hex color", () => {
    const r = validatePreferences({
      theme: {
        id: "88888888-8888-8888-8888-888888888888",
        name: "Test",
        primaryColor: "#GGGGGG",
        accentColor: "#FFC0CB",
      },
    });
    expect(r.ok).toBe(false);
  });

  it("rejects wishList item with negative price", () => {
    const r = validatePreferences({
      wishList: [
        {
          id: "99999999-9999-9999-9999-999999999999",
          title: "Something",
          price: -5,
          addedByPartnerId: "33333333-3333-3333-3333-333333333333",
          createdAt: "2024-01-01T00:00:00Z",
        },
      ],
    });
    expect(r.ok).toBe(false);
  });

  it("rejects wishList item with currency not 3 chars", () => {
    const r = validatePreferences({
      wishList: [
        {
          id: "99999999-9999-9999-9999-999999999999",
          title: "Something",
          currency: "EURO",
          addedByPartnerId: "33333333-3333-3333-3333-333333333333",
          createdAt: "2024-01-01T00:00:00Z",
        },
      ],
    });
    expect(r.ok).toBe(false);
  });
});

// ── Round-trip tests ───────────────────────────────────────────────────────

describe("Round-trip: parse → serialize → re-parse → structural equality", () => {
  const fixtureNames = ["basic-couple.json", "anniversary-event.json", "timeline-100-events.json"];

  for (const name of fixtureNames) {
    it(`round-trips ${name}`, () => {
      const raw = fixture(name);
      const first = validateJournalDeCouple(raw);
      expect(first.ok).toBe(true);
      if (!first.ok) return;

      const serialized = JSON.parse(JSON.stringify(first.data)) as unknown;
      const second = validateJournalDeCouple(serialized);
      expect(second.ok).toBe(true);
      if (!second.ok) return;

      expect(second.data).toEqual(first.data);
    });
  }

  it("round-trips a journal built programmatically", () => {
    const raw = {
      metadata: {
        journalId: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
        coupleId: "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb",
        partner1Id: "cccccccc-cccc-cccc-cccc-cccccccccccc",
        partner2Id: "dddddddd-dddd-dddd-dddd-dddddddddddd",
        anniversaryDate: "2022-03-14",
        createdAt: "2022-03-14T10:00:00Z",
        updatedAt: "2024-12-01T18:30:00Z",
      },
      timeline: {
        events: [
          {
            id: "eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee",
            kind: "milestone",
            title: "Mariage",
            occurredAt: "2023-06-01T14:00:00Z",
            mood: "intimate",
            authorId: "cccccccc-cccc-cccc-cccc-cccccccccccc",
            createdAt: "2023-06-01T20:00:00Z",
            updatedAt: "2023-06-01T20:00:00Z",
          },
        ],
      },
      preferences: {
        language: "fr",
        goals: [],
        wishList: [],
      },
    };

    const first = validateJournalDeCouple(raw);
    expect(first.ok).toBe(true);
    if (!first.ok) return;

    const serialized = JSON.parse(JSON.stringify(first.data)) as unknown;
    const second = validateJournalDeCouple(serialized);
    expect(second.ok).toBe(true);
    if (!second.ok) return;

    expect(second.data.metadata.journalId).toBe(raw.metadata.journalId);
    expect(second.data.timeline.events).toHaveLength(1);
    expect(second.data.timeline.events[0]!.title).toBe("Mariage");
    expect(second.data.preferences.language).toBe("fr");
    expect(second.data.metadata.schemaVersion).toBe("1x1-format-core@1");
  });

  it("round-trip preserves default values injected by Zod", () => {
    const minimal = {
      metadata: {
        journalId: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
        coupleId: "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb",
        partner1Id: "cccccccc-cccc-cccc-cccc-cccccccccccc",
        partner2Id: "dddddddd-dddd-dddd-dddd-dddddddddddd",
        anniversaryDate: "2020-01-01",
        createdAt: "2020-01-01T00:00:00Z",
        updatedAt: "2020-01-01T00:00:00Z",
      },
      timeline: {},
      preferences: {},
    };

    const first = JournalDeCoupleSchema.parse(minimal);
    expect(first.metadata.schemaVersion).toBe("1x1-format-core@1");
    expect(first.metadata.publicKeys).toEqual([]);
    expect(first.timeline.events).toEqual([]);
    expect(first.preferences.language).toBe("fr");
    expect(first.preferences.goals).toEqual([]);
    expect(first.preferences.wishList).toEqual([]);
    expect(first.preferences.notificationsEnabled).toBe(true);
    expect(first.preferences.autoBackupEnabled).toBe(true);

    const serialized = JSON.parse(JSON.stringify(first)) as unknown;
    const second = JournalDeCoupleSchema.parse(serialized);
    expect(second).toEqual(first);
  });

  it("round-trip preserves event-level defaults (tags, attachments, isPrivate)", () => {
    const eventRaw = {
      id: "55555555-5555-5555-5555-555555555555",
      kind: "memory",
      title: "Un souvenir",
      occurredAt: "2021-08-10T12:00:00Z",
      authorId: "33333333-3333-3333-3333-333333333333",
      createdAt: "2021-08-10T20:00:00Z",
      updatedAt: "2021-08-10T20:00:00Z",
    };

    const first = TimelineEventSchema.parse(eventRaw);
    expect(first.tags).toEqual([]);
    expect(first.attachments).toEqual([]);
    expect(first.isPrivate).toBe(false);

    const serialized = JSON.parse(JSON.stringify(first)) as unknown;
    const second = TimelineEventSchema.parse(serialized);
    expect(second).toEqual(first);
  });

  it("round-trip preserves goal defaults (status = active)", () => {
    const raw = {
      metadata: {
        journalId: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
        coupleId: "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb",
        partner1Id: "cccccccc-cccc-cccc-cccc-cccccccccccc",
        partner2Id: "dddddddd-dddd-dddd-dddd-dddddddddddd",
        anniversaryDate: "2020-01-01",
        createdAt: "2020-01-01T00:00:00Z",
        updatedAt: "2020-01-01T00:00:00Z",
      },
      timeline: {},
      preferences: {
        goals: [
          {
            id: "77777777-7777-7777-7777-777777777777",
            title: "Voyager ensemble",
            createdAt: "2024-01-01T00:00:00Z",
          },
        ],
      },
    };

    const first = validateJournalDeCouple(raw);
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    expect(first.data.preferences.goals[0].status).toBe("active");

    const second = validateJournalDeCouple(JSON.parse(JSON.stringify(first.data)));
    expect(second.ok).toBe(true);
    if (!second.ok) return;
    expect(second.data).toEqual(first.data);
  });
});

// ── validateTimelineEvent ──────────────────────────────────────────────────

describe("validateTimelineEvent", () => {
  const validEvent = {
    id: "55555555-5555-5555-5555-555555555555",
    kind: "custom" as const,
    title: "Événement personnalisé",
    occurredAt: "2023-05-01T12:00:00Z",
    authorId: "33333333-3333-3333-3333-333333333333",
    createdAt: "2023-05-01T13:00:00Z",
    updatedAt: "2023-05-01T13:00:00Z",
  };

  it("accepts all valid event kinds", () => {
    const kinds = ["memory", "milestone", "date", "trip", "gift", "conflict_resolved", "custom"];
    for (const kind of kinds) {
      const r = validateTimelineEvent({ ...validEvent, kind });
      expect(r.ok).toBe(true);
    }
  });

  it("accepts all valid mood values", () => {
    const moods = ["joyful", "calm", "tender", "sad", "playful", "intimate", "reflective"];
    for (const mood of moods) {
      const r = validateTimelineEvent({ ...validEvent, mood });
      expect(r.ok).toBe(true);
    }
  });

  it("accepts optional deletedAt", () => {
    const r = validateTimelineEvent({ ...validEvent, deletedAt: "2023-06-01T00:00:00Z" });
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.data.deletedAt).toBe("2023-06-01T00:00:00Z");
  });

  it("accepts location with partial fields", () => {
    const r = validateTimelineEvent({ ...validEvent, location: { name: "Paris" } });
    expect(r.ok).toBe(true);
  });

  it("rejects event missing authorId", () => {
    const { authorId: _, ...rest } = validEvent;
    expect(validateTimelineEvent(rest).ok).toBe(false);
  });

  it("rejects event with non-UUID id", () => {
    expect(validateTimelineEvent({ ...validEvent, id: "bad-id" }).ok).toBe(false);
  });
});
