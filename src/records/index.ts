// Standard project record registry under docs/records/.
//
// A record summary is a small, fixed-layout file that points at the full
// artifact. Reader agents read INDEX.md and one summary instead of scanning
// every decision, review, or research file.

import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { basename, dirname, join, relative, resolve } from "node:path";

export const RECORD_KINDS = [
  "decision",
  "research",
  "review",
  "release",
  "incident",
  "performance",
  "design",
  "environment",
] as const;

export type RecordKind = (typeof RECORD_KINDS)[number];

const PREFIX: Record<RecordKind, string> = {
  decision: "DEC",
  research: "RES",
  review: "REV",
  release: "REL",
  incident: "INC",
  performance: "PERF",
  design: "DES",
  environment: "ENV",
};

export interface RecordEntry {
  readonly path: string;
  readonly record_id: string;
  readonly kind: RecordKind;
  readonly title: string;
  readonly status: string;
  readonly owner: string;
  readonly created: string;
  readonly updated: string;
  readonly source_path: string;
  readonly source_sha256: string;
  readonly tags: readonly string[];
  readonly summary_status: "complete" | "stub" | "needs_review";
  readonly confidence: "low" | "medium" | "high";
  readonly sensitivity: "public" | "internal" | "secret";
  readonly summary: string;
  readonly key_points: readonly string[];
}

const sha256 = (value: string | Buffer): string => createHash("sha256").update(value).digest("hex");

function frontmatter(text: string): { fields: Record<string, string>; body: string } | null {
  const match = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)([\s\S]*)$/.exec(text);
  if (!match) return null;
  const fields: Record<string, string> = {};
  for (const line of (match[1] ?? "").split(/\r?\n/)) {
    const kv = /^([a-z0-9_]+):\s*(.*)$/.exec(line);
    if (kv && kv[1] !== undefined) fields[kv[1]] = (kv[2] ?? "").trim().replace(/^"(.*)"$/, "$1");
  }
  return { fields, body: match[2] ?? "" };
}

function list(value: string | undefined): string[] {
  return (value ?? "").replace(/^\[|\]$/g, "").split(",").map((item) => item.trim()).filter(Boolean);
}

function section(body: string, name: string): string {
  const re = new RegExp(`^## ${name}\\s*$`, "m");
  const match = re.exec(body);
  if (!match) return "";
  const rest = body.slice(match.index + match[0].length);
  const next = /^## /m.exec(rest);
  return (next ? rest.slice(0, next.index) : rest).trim();
}

export function validateRecord(path: string, text: string): RecordEntry {
  const fm = frontmatter(text);
  if (!fm) throw new Error(`${path}: missing frontmatter`);
  const kind = fm.fields["kind"];
  if (!RECORD_KINDS.includes(kind as RecordKind)) throw new Error(`${path}: invalid kind "${String(kind)}"`);
  for (const key of ["record_id", "title", "status", "owner", "created", "updated", "source_path", "source_sha256", "summary_status", "confidence", "sensitivity"]) {
    if (!fm.fields[key]) throw new Error(`${path}: missing ${key}`);
  }
  const summary = section(fm.body, "Summary");
  const keyPoints = section(fm.body, "Key points").split("\n").filter((line) => line.trim().startsWith("-"));
  const required = ["Summary", "Key points", "Decision or finding", "Consequences", "Full record"];
  for (const name of required) {
    if (!section(fm.body, name)) throw new Error(`${path}: missing ## ${name}`);
  }
  if (summary.split(/\s+/).filter(Boolean).length > 120) throw new Error(`${path}: Summary exceeds 120 words`);
  if (keyPoints.length > 5) throw new Error(`${path}: Key points exceeds 5 items`);
  return {
    path,
    record_id: fm.fields["record_id"] ?? "",
    kind: kind as RecordKind,
    title: fm.fields["title"] ?? "",
    status: fm.fields["status"] ?? "",
    owner: fm.fields["owner"] ?? "",
    created: fm.fields["created"] ?? "",
    updated: fm.fields["updated"] ?? "",
    source_path: fm.fields["source_path"] ?? "",
    source_sha256: fm.fields["source_sha256"] ?? "",
    tags: list(fm.fields["tags"]),
    summary_status: (fm.fields["summary_status"] as RecordEntry["summary_status"]) ?? "stub",
    confidence: (fm.fields["confidence"] as RecordEntry["confidence"]) ?? "low",
    sensitivity: (fm.fields["sensitivity"] as RecordEntry["sensitivity"]) ?? "internal",
    summary,
    key_points: keyPoints,
  };
}

async function walk(dir: string): Promise<string[]> {
  if (!existsSync(dir)) return [];
  const out: string[] = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...await walk(path));
    else if (entry.isFile() && entry.name.endsWith(".md") && entry.name !== "INDEX.md") out.push(path);
  }
  return out.sort();
}

export async function collectRecords(projectDir: string): Promise<RecordEntry[]> {
  const root = resolve(projectDir);
  const files = await walk(join(root, "docs", "records"));
  const entries: RecordEntry[] = [];
  const seen = new Set<string>();
  for (const file of files) {
    const rel = relative(join(root, "docs", "records"), file);
    if (rel.startsWith("_") || rel === "README.md" || rel === "INDEX.md") continue;
    const entry = validateRecord(relative(root, file), await readFile(file, "utf8"));
    if (seen.has(entry.record_id)) throw new Error(`duplicate record_id ${entry.record_id}`);
    seen.add(entry.record_id);
    entries.push(entry);
  }
  return entries.sort((a, b) => `${a.kind}:${a.record_id}`.localeCompare(`${b.kind}:${b.record_id}`));
}

export function renderIndex(entries: readonly RecordEntry[]): string {
  const rows = entries.map((entry) =>
    `| ${entry.record_id} | ${entry.kind} | ${entry.title} | ${entry.status} | ${entry.owner} | ${entry.updated} | ${entry.sensitivity} | \`${entry.source_path}\` |`,
  );
  return [
    "# Project records index",
    "",
    "Generated from `docs/records/**` frontmatter. Reader agents read this file and one summary entry.",
    "",
    "| Record | Kind | Title | Status | Owner | Updated | Sensitivity | Full record |",
    "|---|---|---|---|---|---|---|---|",
    ...rows,
    "",
  ].join("\n");
}

export async function writeIndex(projectDir: string): Promise<{ path: string; count: number }> {
  const entries = await collectRecords(projectDir);
  const path = join(resolve(projectDir), "docs", "records", "INDEX.md");
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, renderIndex(entries), "utf8");
  return { path, count: entries.length };
}

export async function checkRecords(projectDir: string): Promise<{ ok: boolean; errors: string[] }> {
  const errors: string[] = [];
  let entries: RecordEntry[] = [];
  try {
    entries = await collectRecords(projectDir);
  } catch (error) {
    return { ok: false, errors: [error instanceof Error ? error.message : String(error)] };
  }
  for (const entry of entries) {
    const source = join(resolve(projectDir), entry.source_path);
    if (!existsSync(source)) {
      errors.push(`${entry.record_id}: missing source ${entry.source_path}`);
      continue;
    }
    const actual = sha256(await readFile(source));
    if (entry.summary_status === "complete" && actual !== entry.source_sha256) {
      errors.push(`${entry.record_id}: source hash changed; update the summary or source_sha256`);
    }
  }
  const indexPath = join(resolve(projectDir), "docs", "records", "INDEX.md");
  const expected = renderIndex(entries);
  if (!existsSync(indexPath) || (await readFile(indexPath, "utf8")) !== expected) {
    errors.push("INDEX.md is stale; run records index");
  }
  return { ok: errors.length === 0, errors };
}

function nextId(entries: readonly RecordEntry[], kind: RecordKind): string {
  const prefix = PREFIX[kind];
  const year = new Date().getUTCFullYear();
  const used = entries
    .filter((entry) => entry.kind === kind && entry.record_id.includes(`-${year}-`))
    .map((entry) => Number(entry.record_id.split("-").at(-1)) || 0);
  const next = String(Math.max(0, ...used) + 1).padStart(3, "0");
  return `${prefix}-${year}-${next}`;
}

const BACKFILL_SOURCES: ReadonlyArray<readonly [string, RecordKind]> = [
  ["docs/decisions", "decision"],
  ["docs/research", "research"],
  ["docs/reviews", "review"],
  ["docs/releases", "release"],
  ["docs/perf", "performance"],
  ["docs/incidents", "incident"],
  ["docs/design", "design"],
  ["docs/specs", "design"],
  ["docs/archive/decisions", "decision"],
  ["docs/archive/research", "research"],
  ["docs/archive/reviews", "review"],
  ["docs/archive/releases", "release"],
  ["docs/archive/specs", "design"],
];

/** Creates stub summaries for existing artifacts that have no record entry. */
export async function backfillRecords(projectDir: string): Promise<{ created: string[] }> {
  const root = resolve(projectDir);
  const existing = new Set((await collectRecords(projectDir)).map((entry) => entry.source_path));
  const created: string[] = [];
  for (const [dir, kind] of BACKFILL_SOURCES) {
    for (const file of await walk(join(root, dir))) {
      if (basename(file).startsWith("_") || basename(file) === "README.md") continue;
      const sourcePath = relative(root, file).replace(/\\/g, "/");
      if (existing.has(sourcePath)) continue;
      const entries = await collectRecords(projectDir);
      const id = nextId(entries, kind);
      const year = String(new Date().getUTCFullYear());
      const path = join(root, "docs", "records", kind, year, `${id}.md`);
      const sourceSha = sha256(await readFile(file));
      const text = `---
record_id: ${id}
kind: ${kind}
title: ${basename(file).replace(/\.md$/, "")}
status: needs_review
owner: context-keeper
created: ${new Date().toISOString().slice(0, 10)}
updated: ${new Date().toISOString().slice(0, 10)}
source_path: ${sourcePath}
source_sha256: ${sourceSha}
tags: []
summary_status: stub
confidence: low
sensitivity: internal
---

## Summary

Pending summary. Read the full record until this is complete.

## Key points

- Pending.

## Decision or finding

- See the full record.

## Consequences

- See the full record.

## Full record

- \`${sourcePath}\`
`;
      await mkdir(dirname(path), { recursive: true });
      await writeFile(path, text, "utf8");
      existing.add(sourcePath);
      created.push(path);
    }
  }
  if (created.length > 0) await writeIndex(projectDir);
  return { created };
}

export async function newRecord(projectDir: string, kind: RecordKind, title: string): Promise<{ path: string; id: string }> {
  const entries = await collectRecords(projectDir);
  const id = nextId(entries, kind);
  const year = String(new Date().getUTCFullYear());
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "record";
  const path = join(resolve(projectDir), "docs", "records", kind, year, `${id}.md`);
  const text = `---
record_id: ${id}
kind: ${kind}
title: ${title}
status: proposed
owner: context-keeper
created: ${new Date().toISOString().slice(0, 10)}
updated: ${new Date().toISOString().slice(0, 10)}
source_path: docs/${kind}s/${slug}.md
source_sha256: ${"0".repeat(64)}
tags: []
summary_status: stub
confidence: low
sensitivity: internal
---

## Summary

Pending summary.

## Key points

- Pending.

## Decision or finding

Pending.

## Consequences

Pending.

## Full record

- \`docs/${kind}s/${slug}.md\`
`;
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, text, "utf8");
  await writeIndex(projectDir);
  return { path, id };
}
