import { z } from "zod";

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

export const JournalEntrySchema = z.object({
  id: z.string().uuid(),
  version: z.literal(1),
  authorId: z.string().uuid(),
  coupleId: z.string().uuid(),
  content: z.string().min(1).max(50_000),
  mood: z.enum(["joyful", "calm", "tender", "sad", "playful", "intimate", "reflective"]).optional(),
  tags: z.array(z.string().max(64)).max(20).default([]),
  attachments: z.array(MediaAttachmentSchema).max(10).default([]),
  isPrivate: z.boolean().default(false),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
  deletedAt: z.string().datetime().optional(),
});

export const JournalSchema = z.object({
  id: z.string().uuid(),
  version: z.literal(1),
  coupleId: z.string().uuid(),
  title: z.string().max(200).default("Notre Journal"),
  entries: z.array(JournalEntrySchema),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
  schemaVersion: z.literal("1x1-format-core@1").default("1x1-format-core@1"),
});

export type MediaAttachment = z.infer<typeof MediaAttachmentSchema>;
export type JournalEntry = z.infer<typeof JournalEntrySchema>;
export type Journal = z.infer<typeof JournalSchema>;
