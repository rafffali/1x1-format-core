import { describe, it, expect } from "vitest";
import { spawnSync } from "node:child_process";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { writeFileSync, unlinkSync } from "node:fs";
import { tmpdir } from "node:os";

const __dirname = dirname(fileURLToPath(import.meta.url));
const cliPath = resolve(__dirname, "../../dist/cli/index.mjs");
const fixturesDir = resolve(__dirname, "../__fixtures__");

function runCli(args: string[]) {
  return spawnSync(process.execPath, [cliPath, ...args], { encoding: "utf8" });
}

function fixture(name: string) {
  return resolve(fixturesDir, name);
}

// ── Exit code 0 — valid documents ─────────────────────────────────────────

describe("CLI exit code 0 — valid documents", () => {
  it("exits 0 for basic-couple.json", () => {
    const r = runCli([fixture("basic-couple.json")]);
    expect(r.status).toBe(0);
  });

  it("exits 0 for anniversary-event.json", () => {
    const r = runCli([fixture("anniversary-event.json")]);
    expect(r.status).toBe(0);
  });

  it("exits 0 for timeline-100-events.json", () => {
    const r = runCli([fixture("timeline-100-events.json")]);
    expect(r.status).toBe(0);
  });

  it("exits 0 for basic-couple.json with --section metadata", () => {
    const r = runCli([fixture("basic-couple.json"), "--section", "metadata"]);
    expect(r.status).toBe(0);
  });

  it("exits 0 for basic-couple.json with --section timeline", () => {
    const r = runCli([fixture("basic-couple.json"), "--section", "timeline"]);
    expect(r.status).toBe(0);
  });

  it("exits 0 for basic-couple.json with --section preferences", () => {
    const r = runCli([fixture("basic-couple.json"), "--section", "preferences"]);
    expect(r.status).toBe(0);
  });
});

// ── Exit code 1 — invalid documents ───────────────────────────────────────

describe("CLI exit code 1 — validation failures", () => {
  it("exits 1 for invalid-journal.json", () => {
    const r = runCli([fixture("invalid-journal.json")]);
    expect(r.status).toBe(1);
  });

  it("writes error details to stderr for invalid-journal.json", () => {
    const r = runCli([fixture("invalid-journal.json")]);
    expect(r.stderr).toMatch(/Invalid/i);
    expect(r.stderr.length).toBeGreaterThan(0);
  });

  it("exits 1 for a dynamically created invalid file", () => {
    const tmp = resolve(tmpdir(), "test-invalid-1x1.json");
    writeFileSync(
      tmp,
      JSON.stringify({ metadata: { journalId: "bad" }, timeline: {}, preferences: {} }),
    );
    try {
      const r = runCli([tmp]);
      expect(r.status).toBe(1);
    } finally {
      unlinkSync(tmp);
    }
  });
});

// ── Exit code 2 — usage / I/O errors ──────────────────────────────────────

describe("CLI exit code 2 — usage and I/O errors", () => {
  it("exits 2 when no file is provided", () => {
    const r = runCli([]);
    expect(r.status).toBe(2);
    expect(r.stderr).toMatch(/missing/i);
  });

  it("exits 2 when file does not exist", () => {
    const r = runCli(["/nonexistent/path/journal.json"]);
    expect(r.status).toBe(2);
    expect(r.stderr).toMatch(/cannot read/i);
  });

  it("exits 2 for a non-JSON file", () => {
    const tmp = resolve(tmpdir(), "test-not-json.txt");
    writeFileSync(tmp, "this is not JSON {{{");
    try {
      const r = runCli([tmp]);
      expect(r.status).toBe(2);
      expect(r.stderr).toMatch(/not valid JSON/i);
    } finally {
      unlinkSync(tmp);
    }
  });

  it("exits 2 for invalid --section value", () => {
    const r = runCli([fixture("basic-couple.json"), "--section", "invalid_section"]);
    expect(r.status).toBe(2);
    expect(r.stderr).toMatch(/Invalid --section/i);
  });
});

// ── --quiet flag ───────────────────────────────────────────────────────────

describe("CLI --quiet flag", () => {
  it("produces no stdout/stderr output for valid file with --quiet", () => {
    const r = runCli([fixture("basic-couple.json"), "--quiet"]);
    expect(r.status).toBe(0);
    expect(r.stdout.trim()).toBe("");
    expect(r.stderr.trim()).toBe("");
  });

  it("produces no output for invalid file with --quiet, exits 1", () => {
    const r = runCli([fixture("invalid-journal.json"), "--quiet"]);
    expect(r.status).toBe(1);
    expect(r.stdout.trim()).toBe("");
    expect(r.stderr.trim()).toBe("");
  });
});

// ── --json flag ────────────────────────────────────────────────────────────

describe("CLI --json flag", () => {
  it("emits valid JSON for a valid file", () => {
    const r = runCli([fixture("basic-couple.json"), "--json"]);
    expect(r.status).toBe(0);
    const parsed = JSON.parse(r.stdout) as { valid: boolean; schemaVersion: string; formatCoreVersion: string; section: string };
    expect(parsed.valid).toBe(true);
    expect(typeof parsed.schemaVersion).toBe("string");
    expect(typeof parsed.formatCoreVersion).toBe("string");
    expect(parsed.section).toBe("full");
  });

  it("emits valid JSON with errors array for an invalid file", () => {
    const r = runCli([fixture("invalid-journal.json"), "--json"]);
    expect(r.status).toBe(1);
    const parsed = JSON.parse(r.stdout) as { valid: boolean; errors: unknown[] };
    expect(parsed.valid).toBe(false);
    expect(Array.isArray(parsed.errors)).toBe(true);
    expect(parsed.errors.length).toBeGreaterThan(0);
  });

  it("emits section field matching --section option", () => {
    const r = runCli([fixture("basic-couple.json"), "--json", "--section", "metadata"]);
    expect(r.status).toBe(0);
    const parsed = JSON.parse(r.stdout) as { valid: boolean; section: string };
    expect(parsed.valid).toBe(true);
    expect(parsed.section).toBe("metadata");
  });

  it("error objects have path and message fields", () => {
    const r = runCli([fixture("invalid-journal.json"), "--json"]);
    const parsed = JSON.parse(r.stdout) as { errors: Array<{ path: string; message: string }> };
    expect(parsed.errors[0]).toHaveProperty("path");
    expect(parsed.errors[0]).toHaveProperty("message");
  });
});

// ── Human-readable output ──────────────────────────────────────────────────

describe("CLI human-readable output", () => {
  it("prints ✓ Valid to stdout for a valid file", () => {
    const r = runCli([fixture("basic-couple.json")]);
    expect(r.stdout).toMatch(/Valid/);
  });

  it("prints ✗ Invalid to stderr for an invalid file", () => {
    const r = runCli([fixture("invalid-journal.json")]);
    expect(r.stderr).toMatch(/Invalid/);
  });

  it("mentions schema version in valid output", () => {
    const r = runCli([fixture("basic-couple.json")]);
    expect(r.stdout).toMatch(/1x1-format-core@1/);
  });

  it("reports correct section name in --section mode", () => {
    const r = runCli([fixture("basic-couple.json"), "--section", "timeline"]);
    expect(r.stdout).toMatch(/timeline/);
  });
});

// ── --version flag ─────────────────────────────────────────────────────────

describe("CLI --version / -v", () => {
  it("exits 0 and prints version for --version", () => {
    const r = runCli(["--version"]);
    expect(r.status).toBe(0);
    expect(r.stdout).toMatch(/1x1-format-core/);
  });

  it("exits 0 and prints version for -v", () => {
    const r = runCli(["-v"]);
    expect(r.status).toBe(0);
    expect(r.stdout).toMatch(/1x1-format-core/);
  });
});

// ── --help flag ────────────────────────────────────────────────────────────

describe("CLI --help / -h", () => {
  it("exits 0 and shows usage for --help", () => {
    const r = runCli(["--help"]);
    expect(r.status).toBe(0);
    expect(r.stdout).toMatch(/USAGE/);
    expect(r.stdout).toMatch(/EXIT CODES/);
  });

  it("exits 0 and shows usage for -h", () => {
    const r = runCli(["-h"]);
    expect(r.status).toBe(0);
    expect(r.stdout).toMatch(/USAGE/);
  });
});
