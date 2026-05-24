import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  validateJournalDeCouple,
  validateMetadata,
  validateTimeline,
  validatePreferences,
  type ValidationResult,
} from "../validators/index.js";
import type {
  JournalDeCouple,
  JournalMetadata,
  JournalTimeline,
  JournalPreferences,
} from "../schema/index.js";
import { FORMAT_CORE_VERSION, SCHEMA_VERSION } from "../index.js";

type Section = "metadata" | "timeline" | "preferences";
type AnyValidationResult =
  | ValidationResult<JournalDeCouple>
  | ValidationResult<JournalMetadata>
  | ValidationResult<JournalTimeline>
  | ValidationResult<JournalPreferences>;

interface CliOptions {
  filePath: string;
  section: Section | null;
  jsonOutput: boolean;
  quiet: boolean;
}

function parseArgs(argv: string[]): CliOptions {
  const args = argv.slice(2);
  const opts: CliOptions = { filePath: "", section: null, jsonOutput: false, quiet: false };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === "--json") {
      opts.jsonOutput = true;
    } else if (arg === "--quiet") {
      opts.quiet = true;
    } else if (arg === "--section") {
      i++;
      const next = args[i];
      if (next === undefined || !["metadata", "timeline", "preferences"].includes(next)) {
        process.stderr.write(`Invalid --section value: "${next ?? ""}". Must be one of: metadata, timeline, preferences\n`);
        process.exit(2);
      }
      opts.section = next as Section;
    } else if (arg === "--help" || arg === "-h") {
      printHelp();
      process.exit(0);
    } else if (arg === "--version" || arg === "-v") {
      console.log(`1x1-format-core v${FORMAT_CORE_VERSION} (schema: ${SCHEMA_VERSION})`);
      process.exit(0);
    } else if (arg !== undefined && !arg.startsWith("--")) {
      opts.filePath = arg;
    }
  }

  if (!opts.filePath) {
    process.stderr.write("Error: missing <file.json> argument.\n");
    printHelp();
    process.exit(2);
  }

  return opts;
}

function printHelp(): void {
  console.log(`
1x1-validate — Journal de Couple schema certification tool
version ${FORMAT_CORE_VERSION} | schema ${SCHEMA_VERSION}

USAGE
  1x1-validate <file.json> [options]

OPTIONS
  --section <metadata|timeline|preferences>
      Validate only one section instead of the full journal
  --json
      Emit structured JSON output (useful for CI pipelines and third-party tools)
  --quiet
      Suppress all output; use exit code only (0 = valid, 1 = invalid, 2 = error)
  --version, -v
      Print version information
  --help, -h
      Show this help message

EXIT CODES
  0   Document is valid
  1   Validation failed (schema errors found)
  2   Usage or I/O error

EXAMPLES
  # Validate a full journal
  1x1-validate ./journal.json

  # Validate only the metadata section
  1x1-validate ./journal.json --section metadata

  # CI-friendly JSON output
  1x1-validate ./journal.json --json
`.trim());
}

function loadJson(filePath: string): unknown {
  const abs = resolve(filePath);
  let raw: string;
  try {
    raw = readFileSync(abs, "utf8");
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    process.stderr.write(`Error: cannot read file "${abs}": ${msg}\n`);
    process.exit(2);
  }
  try {
    return JSON.parse(raw);
  } catch {
    process.stderr.write(`Error: "${abs}" is not valid JSON.\n`);
    process.exit(2);
  }
}

function run(): void {
  const opts = parseArgs(process.argv);
  const data = loadJson(opts.filePath);
  const record = data as Record<string, unknown>;

  let result: AnyValidationResult;

  if (opts.section === "metadata") {
    result = validateMetadata(record["metadata"] ?? data);
  } else if (opts.section === "timeline") {
    result = validateTimeline(record["timeline"] ?? data);
  } else if (opts.section === "preferences") {
    result = validatePreferences(record["preferences"] ?? data);
  } else {
    result = validateJournalDeCouple(data);
  }

  if (opts.quiet) {
    process.exit(result.ok ? 0 : 1);
  }

  if (opts.jsonOutput) {
    const output = result.ok
      ? {
          valid: true,
          schemaVersion: SCHEMA_VERSION,
          formatCoreVersion: FORMAT_CORE_VERSION,
          file: opts.filePath,
          section: opts.section ?? "full",
        }
      : {
          valid: false,
          schemaVersion: SCHEMA_VERSION,
          formatCoreVersion: FORMAT_CORE_VERSION,
          file: opts.filePath,
          section: opts.section ?? "full",
          errors: result.errors.map((e) => ({
            path: e.path.join("."),
            message: e.message,
            code: e.code,
          })),
        };
    console.log(JSON.stringify(output, null, 2));
    process.exit(result.ok ? 0 : 1);
  }

  const target = opts.section ? `section "${opts.section}"` : "full journal";
  if (result.ok) {
    console.log(`✓  Valid — ${target} conforms to ${SCHEMA_VERSION}`);
    process.exit(0);
  } else {
    process.stderr.write(`✗  Invalid — ${target} has ${result.errors.length} error(s):\n\n`);
    for (const err of result.errors) {
      const path = err.path.length > 0 ? err.path.join(".") : "(root)";
      process.stderr.write(`   [${path}] ${err.message}\n`);
    }
    process.exit(1);
  }
}

run();
