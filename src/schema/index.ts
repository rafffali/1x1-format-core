import { z } from "zod";

// ── Primitives ─────────────────────────────────────────────────────────────

export const PublicKeySchema = z.object({
  keyId: z.string().uuid(),
  algorithm: z.enum(["ECDH-P256", "ECDH-P384", "X25519"]),
  publicKeyBase64: z.string().min(1),
  createdAt: z.string().datetime(),
  expiresAt: z.string().datetime().optional(),
});

// ── Section 1 – Metadata ───────────────────────────────────────────────────

export const JournalMetadataSchema = z.object({
  journalId: z.string().uuid(),
  coupleId: z.string().uuid(),
  partner1Id: z.string().uuid(),
  partner2Id: z.string().uuid(),
  anniversaryDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "YYYY-MM-DD format required"),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
  publicKeys: z.array(PublicKeySchema).max(10).default([]),
  schemaVersion: z.literal("1x1-format-core@1").default("1x1-format-core@1"),
});

// ── Section 2 – Timeline ───────────────────────────────────────────────────

export const EventKindSchema = z.enum([
  "memory",
  "milestone",
  "date",
  "trip",
  "gift",
  "conflict_resolved",
  "custom",
]);

export const MediaAttachmentSchema = z.object({
  id: z.string().uuid(),
  type: z.enum(["image", "audio", "video", "document"]),
  mimeType: z.string(),
  url: z.string().url().optional(),
  encryptedBlob: z.instanceof(Uint8Array).optional(),
  size: z.number().int().nonnegative(),
  checksum: z.string().regex(/^sha256:[0-9a-f]{64}$/),
  createdAt: z.string().datetime(),
});

export const TimelineEventSchema = z.object({
  id: z.string().uuid(),
  kind: EventKindSchema,
  title: z.string().min(1).max(200),
  description: z.string().max(10_000).optional(),
  occurredAt: z.string().datetime(),
  location: z
    .object({
      name: z.string().max(200).optional(),
      lat: z.number().min(-90).max(90).optional(),
      lng: z.number().min(-180).max(180).optional(),
    })
    .optional(),
  mood: z
    .enum(["joyful", "calm", "tender", "sad", "playful", "intimate", "reflective"])
    .optional(),
  tags: z.array(z.string().max(64)).max(20).default([]),
  attachments: z.array(MediaAttachmentSchema).max(10).default([]),
  authorId: z.string().uuid(),
  isPrivate: z.boolean().default(false),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
  deletedAt: z.string().datetime().optional(),
});

export const JournalTimelineSchema = z.object({
  events: z.array(TimelineEventSchema).default([]),
});

// ── Section 3 – Preferences ────────────────────────────────────────────────

export const ThemeSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(100),
  primaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  fontFamily: z.string().max(100).optional(),
});

export const GoalSchema = z.object({
  id: z.string().uuid(),
  title: z.string().min(1).max(200),
  description: z.string().max(2000).optional(),
  targetDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  status: z.enum(["active", "achieved", "abandoned"]).default("active"),
  createdAt: z.string().datetime(),
});

export const WishListItemSchema = z.object({
  id: z.string().uuid(),
  title: z.string().min(1).max(200),
  url: z.string().url().optional(),
  price: z.number().nonnegative().optional(),
  currency: z.string().length(3).optional(),
  addedByPartnerId: z.string().uuid(),
  isFulfilled: z.boolean().default(false),
  createdAt: z.string().datetime(),
});

export const JournalPreferencesSchema = z.object({
  theme: ThemeSchema.optional(),
  goals: z.array(GoalSchema).max(100).default([]),
  wishList: z.array(WishListItemSchema).max(500).default([]),
  language: z.string().length(2).default("fr"),
  notificationsEnabled: z.boolean().default(true),
  autoBackupEnabled: z.boolean().default(true),
});

// ── Root Journal de Couple ─────────────────────────────────────────────────

export const JournalDeCoupleSchema = z.object({
  metadata: JournalMetadataSchema,
  timeline: JournalTimelineSchema,
  preferences: JournalPreferencesSchema,
});

// ── TypeScript types ───────────────────────────────────────────────────────

export type PublicKey = z.infer<typeof PublicKeySchema>;
export type JournalMetadata = z.infer<typeof JournalMetadataSchema>;
export type EventKind = z.infer<typeof EventKindSchema>;
export type MediaAttachment = z.infer<typeof MediaAttachmentSchema>;
export type TimelineEvent = z.infer<typeof TimelineEventSchema>;
export type JournalTimeline = z.infer<typeof JournalTimelineSchema>;
export type Theme = z.infer<typeof ThemeSchema>;
export type Goal = z.infer<typeof GoalSchema>;
export type WishListItem = z.infer<typeof WishListItemSchema>;
export type JournalPreferences = z.infer<typeof JournalPreferencesSchema>;
export type JournalDeCouple = z.infer<typeof JournalDeCoupleSchema>;
