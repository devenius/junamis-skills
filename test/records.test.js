import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { backfillRecords, checkRecords, newRecord, validateRecord, writeIndex } from "../dist/records/index.js";

const sha = (value) => createHash("sha256").update(value).digest("hex");

function fixture() {
  const dir = mkdtempSync(join(tmpdir(), "junamis-records-"));
  const source = join(dir, "docs", "decisions", "0001-example.md");
  mkdirSync(join(dir, "docs", "decisions"), { recursive: true });
  writeFileSync(source, "# Decision\n\nUse one layout.\n");
  const entry = `---
record_id: DEC-2026-001
kind: decision
title: Use one layout
status: accepted
owner: context-keeper
created: 2026-12-06
updated: 2026-12-06
source_path: docs/decisions/0001-example.md
source_sha256: ${sha(readFileSync(source))}
tags: [records]
summary_status: complete
confidence: high
sensitivity: internal
---

## Summary

Every project record uses one summary layout.

## Key points

- Reader agents read the index.
- Full artifacts stay in their own folders.

## Decision or finding

- Use the standard layout.

## Consequences

- Less context is loaded.

## Full record

- docs/decisions/0001-example.md
`;
  const path = join(dir, "docs", "records", "decision", "2026", "DEC-2026-001.md");
  mkdirSync(join(dir, "docs", "records", "decision", "2026"), { recursive: true });
  writeFileSync(path, entry);
  return { dir, path };
}

test("a standard record validates", () => {
  const { path } = fixture();
  const entry = validateRecord("DEC-2026-001.md", readFileSync(path, "utf8"));
  assert.equal(entry.record_id, "DEC-2026-001");
  assert.equal(entry.summary_status, "complete");
  assert.equal(entry.key_points.length, 2);
});

test("an overlong summary or too many key points fail", () => {
  const overlong = `---
record_id: DEC-2026-002
kind: decision
title: Bad
status: accepted
owner: context-keeper
created: 2026-12-06
updated: 2026-12-06
source_path: docs/decisions/x.md
source_sha256: ${"0".repeat(64)}
summary_status: complete
confidence: high
sensitivity: internal
---

## Summary

${Array.from({ length: 121 }, () => "word").join(" ")}

## Key points

${Array.from({ length: 6 }, (_, index) => `- point ${index}`).join("\n")}

## Decision or finding

- x

## Consequences

- x

## Full record

- x
`;
  assert.throws(() => validateRecord("x.md", overlong), /Summary exceeds 120 words/);
});

test("index and check are deterministic", async () => {
  const { dir } = fixture();
  try {
    const first = await writeIndex(dir);
    assert.equal(first.count, 1);
    const before = readFileSync(first.path, "utf8");
    await writeIndex(dir);
    assert.equal(readFileSync(first.path, "utf8"), before);
    const result = await checkRecords(dir);
    assert.equal(result.ok, true, result.errors.join("\n"));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("backfill creates stubs for existing artifacts", async () => {
  const { dir } = fixture();
  try {
    writeFileSync(join(dir, "docs", "decisions", "0002-another.md"), "# Another\n");
    const result = await backfillRecords(dir);
    assert.equal(result.created.length, 1);
    const text = readFileSync(result.created[0], "utf8");
    assert.match(text, /summary_status: stub/);
    assert.match(text, /source_path: docs\/decisions\/0002-another.md/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("new allocates the next id and writes a stub", async () => {
  const { dir } = fixture();
  try {
    const result = await newRecord(dir, "decision", "Another decision");
    assert.match(result.id, /^DEC-\d{4}-002$/);
    const text = readFileSync(result.path, "utf8");
    assert.match(text, /summary_status: stub/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
