# 1x1 Format Core — Schema Documentation

**Package:** `@1x1/format-core` · **Schema Version:** `1x1-format-core@1` · **JSON Schema Draft:** 07

The `1x1-format-core` schema defines the universal, interoperable structure of the **Journal de Couple** — the canonical data format shared across all 1x1 apps, third-party integrations, and backup archives.

---

## Structure Overview

A Journal de Couple file is a JSON object with three top-level sections:

```
JournalDeCouple
├── metadata       — identity, key material, versioning
├── timeline       — ordered list of shared events
└── preferences    — couple-level UI/UX and goal settings
```

All datetime fields are ISO 8601 strings (`YYYY-MM-DDTHH:mm:ssZ`).  
All IDs are UUIDs (RFC 4122, version 4).  
All binary blobs (encrypted media) are serialised as `Uint8Array` at the Zod layer; downstream apps must base64-encode them before writing to JSON.

---

## Section 1 — `metadata`

Identity and cryptographic header of the journal.

| Field | Type | Required | Description |
|---|---|---|---|
| `journalId` | uuid | ✓ | Unique journal identifier. Never reused across couples. |
| `coupleId` | uuid | ✓ | Stable couple identifier, shared across devices. |
| `partner1Id` | uuid | ✓ | UUID of the first partner (author order). |
| `partner2Id` | uuid | ✓ | UUID of the second partner. |
| `anniversaryDate` | `YYYY-MM-DD` | ✓ | Couple anniversary. Used as a timeline anchor. |
| `createdAt` | datetime | ✓ | Journal creation timestamp. |
| `updatedAt` | datetime | ✓ | Last modification timestamp. |
| `publicKeys` | `PublicKey[]` | — | Up to 10 active public keys for E2E encryption. |
| `schemaVersion` | `"1x1-format-core@1"` | — | Literal constant. Defaults to current version. |

### `PublicKey`

| Field | Type | Required | Description |
|---|---|---|---|
| `keyId` | uuid | ✓ | Key fingerprint (UUID form). |
| `algorithm` | enum | ✓ | `ECDH-P256` \| `ECDH-P384` \| `X25519` |
| `publicKeyBase64` | string | ✓ | Base64-encoded raw public key bytes. |
| `createdAt` | datetime | ✓ | Key generation timestamp. |
| `expiresAt` | datetime | — | Optional key expiry. |

---

## Section 2 — `timeline`

Chronological list of couple events.

### `TimelineEvent`

| Field | Type | Required | Description |
|---|---|---|---|
| `id` | uuid | ✓ | Event identifier. |
| `kind` | enum | ✓ | See event kinds below. |
| `title` | string (1–200) | ✓ | Short event title. |
| `description` | string (≤10 000) | — | Rich text description. |
| `occurredAt` | datetime | ✓ | When the event happened. |
| `location` | `Location` | — | Optional geo/label data. |
| `mood` | enum | — | Emotional tone of the moment. |
| `tags` | string[] (≤20, each ≤64 chars) | — | Free-form labels. |
| `attachments` | `MediaAttachment[]` (≤10) | — | Photos, audio, etc. |
| `authorId` | uuid | ✓ | Which partner created this event. |
| `isPrivate` | boolean | — | Private events are visible only to the author. Default: `false`. |
| `createdAt` | datetime | ✓ | Record creation timestamp. |
| `updatedAt` | datetime | ✓ | Last edit timestamp. |
| `deletedAt` | datetime | — | Soft-delete marker. |

### Event Kinds (`EventKind`)

| Value | Meaning |
|---|---|
| `memory` | A shared memory or spontaneous moment. |
| `milestone` | A significant relationship milestone. |
| `date` | A planned or completed date night. |
| `trip` | A trip or travel together. |
| `gift` | A gift given or received. |
| `conflict_resolved` | A conflict that was worked through. |
| `custom` | User-defined event type. |

### Mood Values

`joyful` · `calm` · `tender` · `sad` · `playful` · `intimate` · `reflective`

### `Location`

| Field | Type | Description |
|---|---|---|
| `name` | string (≤200) | Human-readable place name. |
| `lat` | number [−90, 90] | Latitude. |
| `lng` | number [−180, 180] | Longitude. |

### `MediaAttachment`

| Field | Type | Required | Description |
|---|---|---|---|
| `id` | uuid | ✓ | Attachment identifier. |
| `type` | enum | ✓ | `image` \| `audio` \| `video` \| `document` |
| `mimeType` | string | ✓ | MIME type (e.g. `image/jpeg`). |
| `url` | uri | — | Remote URL (non-encrypted storage). |
| `encryptedBlob` | binary | — | AES-256-GCM encrypted bytes (mutually exclusive with `url`). |
| `size` | integer ≥ 0 | ✓ | File size in bytes. |
| `checksum` | `sha256:<hex>` | ✓ | SHA-256 integrity check. |
| `createdAt` | datetime | ✓ | Upload timestamp. |

---

## Section 3 — `preferences`

Couple-level UI and goal configuration.

| Field | Type | Required | Description |
|---|---|---|---|
| `theme` | `Theme` | — | Visual theme override. |
| `goals` | `Goal[]` (≤100) | — | Shared relationship goals. |
| `wishList` | `WishListItem[]` (≤500) | — | Shared wish list. |
| `language` | ISO 639-1 (2 chars) | — | UI language. Default: `"fr"`. |
| `notificationsEnabled` | boolean | — | Default: `true`. |
| `autoBackupEnabled` | boolean | — | Default: `true`. |

### `Theme`

| Field | Type | Required | Description |
|---|---|---|---|
| `id` | uuid | ✓ | Theme identifier. |
| `name` | string (1–100) | ✓ | Display name. |
| `primaryColor` | `#RRGGBB` | ✓ | Hex color. |
| `accentColor` | `#RRGGBB` | ✓ | Hex accent color. |
| `fontFamily` | string (≤100) | — | CSS font-family string. |

### `Goal`

| Field | Type | Required | Description |
|---|---|---|---|
| `id` | uuid | ✓ | Goal identifier. |
| `title` | string (1–200) | ✓ | Goal label. |
| `description` | string (≤2000) | — | Longer description. |
| `targetDate` | `YYYY-MM-DD` | — | Optional target completion date. |
| `status` | enum | — | `active` \| `achieved` \| `abandoned`. Default: `active`. |
| `createdAt` | datetime | ✓ | Creation timestamp. |

### `WishListItem`

| Field | Type | Required | Description |
|---|---|---|---|
| `id` | uuid | ✓ | Item identifier. |
| `title` | string (1–200) | ✓ | Item name. |
| `url` | uri | — | Product/reference URL. |
| `price` | number ≥ 0 | — | Price hint. |
| `currency` | string (3 chars) | — | ISO 4217 currency code. |
| `addedByPartnerId` | uuid | ✓ | Who added the item. |
| `isFulfilled` | boolean | — | Default: `false`. |
| `createdAt` | datetime | ✓ | Creation timestamp. |

---

## Validation

### Using the SDK (TypeScript / JS)

```ts
import { validateJournalDeCouple } from "@1x1/format-core";

const result = validateJournalDeCouple(rawData);

if (result.ok) {
  console.log("Valid journal:", result.data);
} else {
  console.error("Validation errors:", result.errors);
}
```

Granular validators are also exported:

```ts
import {
  validateMetadata,
  validateTimeline,
  validatePreferences,
  validateTimelineEvent,
} from "@1x1/format-core";
```

### Using the JSON Schema (any language)

The `schema.json` file at the package root is a JSON Schema Draft-07 document.  
Use any compliant validator (e.g. `ajv`, `jsonschema`, Python `jsonschema`):

```js
import Ajv from "ajv";
import addFormats from "ajv-formats";
import schema from "@1x1/format-core/schema.json" assert { type: "json" };

const ajv = new Ajv();
addFormats(ajv);
const validate = ajv.compile(schema);

const valid = validate(data);
if (!valid) console.error(validate.errors);
```

---

## Interoperability Guide

The 1x1 format is designed so any third-party app can import and export journals without SDK dependency.

### Export (any app → 1x1)

1. Build a JSON object conforming to `JournalDeCouple`.
2. Set `metadata.schemaVersion` to `"1x1-format-core@1"`.
3. Validate against `schema.json` before writing.
4. Compress with gzip or zstd for transport (`Content-Encoding: gzip`).
5. Use `.1x1.json` as the file extension, `.1x1.json.gz` when compressed.

### Import (1x1 → any app)

1. Decompress the file if needed.
2. Validate the JSON against `schema.json`.
3. Check `metadata.schemaVersion` — reject unknown versions gracefully.
4. Unknown top-level keys MUST be ignored (`additionalProperties: false` only applies at validation time; importers should be lenient for forward-compatibility).

### Minimal valid example

```json
{
  "metadata": {
    "journalId": "11111111-1111-1111-1111-111111111111",
    "coupleId": "22222222-2222-2222-2222-222222222222",
    "partner1Id": "33333333-3333-3333-3333-333333333333",
    "partner2Id": "44444444-4444-4444-4444-444444444444",
    "anniversaryDate": "2020-06-15",
    "createdAt": "2020-06-15T00:00:00Z",
    "updatedAt": "2024-01-01T00:00:00Z",
    "schemaVersion": "1x1-format-core@1"
  },
  "timeline": { "events": [] },
  "preferences": {}
}
```

---

## Versioning

The `schemaVersion` field is a literal constant. Breaking schema changes will increment this string (e.g. `1x1-format-core@2`). Non-breaking additions (new optional fields) do not change the version. Migration guides will be published in `CHANGELOG.md` for each major version bump.
