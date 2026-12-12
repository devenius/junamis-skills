#!/usr/bin/env node
// Deterministic qualification index and record validator.
//
// Each qualification/EQ-Txx.yaml record pins the revisions it was produced
// against. This script recomputes those hashes, so a material change to a task
// specification, starter fixture, rubric, acceptance module or reference
// overlay invalidates the record until it is regenerated after requalification.
//
// `--check` fails when a record is stale or malformed and when index.yaml does
// not match the records.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import YAML from 'yaml';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '..', '..', '..');
const L2 = path.resolve(HERE, '..', '..', 'fixtures', 'evaluations', 'l2');
const QUALIFICATION = path.join(L2, 'qualification');
const INDEX = path.join(QUALIFICATION, 'index.yaml');

const STATUS = new Set(['qualified', 'blocked', 'failed']);
const CLASSIFICATION = new Set([
  'explicit-public-contract',
  'observable-behavioral-requirement',
  'mandatory-architectural-constraint',
  'incidental-reference-detail',
  'undocumented-assumption'
]);

function hashFile(file) {
  return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

function hashTree(dir) {
  const rows = [];
  const walk = (current, prefix) => {
    for (const entry of fs.readdirSync(current, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
      const full = path.join(current, entry.name);
      const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
      if (entry.isSymbolicLink()) rows.push(`${rel}\0link\0${fs.readlinkSync(full)}`);
      else if (entry.isDirectory()) { rows.push(`${rel}\0dir`); walk(full, rel); }
      else if (entry.isFile()) rows.push(`${rel}\0file\0${hashFile(full)}`);
      else rows.push(`${rel}\0other`);
    }
  };
  walk(dir, '');
  return crypto.createHash('sha256').update(rows.join('\n')).digest('hex');
}

function revisionHash(entry) {
  if (entry.file) return hashFile(path.join(REPO, entry.file));
  if (entry.dir) return hashTree(path.join(REPO, entry.dir));
  throw new Error('revision entry needs file or dir');
}

const REQUIRED_REVISIONS = ['task_spec', 'starter_fixture', 'rubric', 'acceptance_harness', 'reference'];

function validate(task, doc) {
  const errors = [];
  if (doc.schema !== 'junamis.l2_task_qualification.v1') errors.push(`${task}: schema must be junamis.l2_task_qualification.v1`);
  if (doc.task !== task) errors.push(`${task}: task field is ${doc.task}`);
  if (!STATUS.has(doc.status)) errors.push(`${task}: status must be qualified|blocked|failed`);
  for (const key of ['title', 'qualified_at', 'environment', 'revisions', 'traceability', 'evidence', 'isolation', 'reproducibility', 'cleanup', 'limitations']) {
    if (doc[key] === undefined) errors.push(`${task}: missing ${key}`);
  }
  for (const key of REQUIRED_REVISIONS) {
    const entry = doc.revisions?.[key];
    if (!entry || (!entry.file && !entry.dir)) { errors.push(`${task}: revisions.${key} needs file or dir`); continue; }
    const expected = revisionHash(entry);
    if (entry.sha256 !== expected) errors.push(`${task}: revisions.${key} is stale (recorded ${entry.sha256 ?? 'none'}, actual ${expected})`);
  }
  const seen = new Set();
  for (const row of doc.traceability ?? []) {
    if (!row.check) errors.push(`${task}: traceability row without check`);
    if (seen.has(row.check)) errors.push(`${task}: duplicate traceability for ${row.check}`);
    seen.add(row.check);
    if (!row.requirement) errors.push(`${task}: ${row.check} has no public requirement`);
    if (!CLASSIFICATION.has(row.classification)) errors.push(`${task}: ${row.check} has invalid classification ${row.classification}`);
    if (!row.expected) errors.push(`${task}: ${row.check} has no expected behavior`);
    if (row.classification === 'undocumented-assumption') errors.push(`${task}: ${row.check} still classified as an undocumented assumption`);
    if (row.classification === 'incidental-reference-detail' && doc.status === 'qualified') errors.push(`${task}: ${row.check} is still an incidental reference detail`);
  }
  if (doc.status !== 'qualified' && !doc.status_reason) errors.push(`${task}: a non-qualified status needs status_reason`);
  if (doc.status === 'qualified') {
    const evidence = doc.evidence ?? {};
    for (const key of ['reference', 'independent', 'alternative']) {
      if (!evidence[key]) errors.push(`${task}: evidence.${key} missing`);
      else if (evidence[key].status !== 'pass') errors.push(`${task}: evidence.${key} is ${evidence[key].status}, not pass`);
    }
    if (!Array.isArray(evidence.negatives) || evidence.negatives.length < 4) errors.push(`${task}: at least four negative controls are required`);
    for (const negative of evidence.negatives ?? []) {
      if (!negative.name || !negative.variant) errors.push(`${task}: negative control needs name and variant`);
      if (!Array.isArray(negative.failed_checks) || !negative.failed_checks.length) errors.push(`${task}: negative ${negative.name} records no failing check`);
    }
    if (!Array.isArray(evidence.manipulation) || !evidence.manipulation.length) errors.push(`${task}: manipulation evidence missing`);

    for (const item of evidence.manipulation ?? []) {
      if (item.rejected !== true) errors.push(`${task}: manipulation ${item.name} was not rejected`);
    }
    if (doc.isolation?.verified !== true) errors.push(`${task}: isolation not verified`);
    if (doc.reproducibility?.consistent !== true) errors.push(`${task}: reproducibility not consistent`);
    if (doc.cleanup?.verified !== true) errors.push(`${task}: cleanup not verified`);
    if (errors.length) errors.push(`${task}: cannot be qualified with the errors above`);
  }
  return errors;
}

function build() {
  const files = fs.existsSync(QUALIFICATION)
    ? fs.readdirSync(QUALIFICATION).filter((name) => /^EQ-T\d\d\.yaml$/.test(name)).sort()
    : [];
  const records = [];
  const errors = [];
  for (const name of files) {
    const bytes = fs.readFileSync(path.join(QUALIFICATION, name));
    const doc = YAML.parse(bytes.toString('utf8'));
    errors.push(...validate(doc.task ?? name.replace(/\.yaml$/, ''), doc));
    records.push({
      task: doc.task,
      file: name,
      status: doc.status,
      qualified_at: doc.qualified_at,
      sha256: crypto.createHash('sha256').update(bytes).digest('hex')
    });
  }
  return { index: { schema: 'junamis.l2_qualification_index.v1', records }, errors };
}

// Pin every revision hash from the files currently on disk. Records are
// rewritten canonically; run this only when no owner is editing them.
function fill() {
  const files = fs.readdirSync(QUALIFICATION).filter((name) => /^EQ-T\d\d\.yaml$/.test(name)).sort();
  for (const name of files) {
    const file = path.join(QUALIFICATION, name);
    const doc = YAML.parse(fs.readFileSync(file, 'utf8'));
    for (const entry of Object.values(doc.revisions ?? {})) {
      if (entry && (entry.file || entry.dir)) entry.sha256 = revisionHash(entry);
    }
    fs.writeFileSync(file, `${YAML.stringify(doc, { lineWidth: 0 })}`);
  }
}

export { hashTree, validate };

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (!isMain) {
  // Imported by tests: export the pure helpers without running the generator.
} else {
if (process.argv.includes('--fill')) fill();
const { index, errors } = build();
const expected = `${YAML.stringify(index, { lineWidth: 0 })}`;
if (process.argv.includes('--check')) {
  if (errors.length) {
    for (const error of errors) console.error(`qualification: ${error}`);
    process.exit(1);
  }
  const actual = fs.existsSync(INDEX) ? fs.readFileSync(INDEX, 'utf8') : '';
  if (actual !== expected) {
    console.error('qualification-index: stale; run node scripts/evaluation/harness/generate-qualification-index.mjs');
    process.exit(1);
  }
  console.log('qualification-index: ok');
} else {
  if (errors.length) {
    for (const error of errors) console.error(`qualification: ${error}`);
    process.exitCode = 1;
  }
  fs.mkdirSync(QUALIFICATION, { recursive: true });
  fs.writeFileSync(INDEX, expected);
  console.log(`qualification-index: wrote ${INDEX}`);
}
}
