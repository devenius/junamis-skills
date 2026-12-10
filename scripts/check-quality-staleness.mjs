#!/usr/bin/env node
// Opt-in quality-evidence staleness check. Not part of `pnpm check`.
// Computes the effective status of claim-level evidence against the current
// skill content, an explicit as-of date and an optional environment.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { abs, readYaml, loadCatalog, idsOf, loadSchemas, schemaErrors } from './lib/common.mjs';
import { effectiveQualityStatus, isIsoDate, validateQualityDocument } from './lib/rules.mjs';

// Canonical skill hash: sorted POSIX relative file paths; for each file
// `path\0size\0bytes\0` is fed to SHA-256. Directories are represented only by
// their files. The result is `sha256:<hex>`.
export function canonicalSkillHash(directory) {
  if (!fs.existsSync(directory) || !fs.lstatSync(directory).isDirectory()) return null;
  const files = [];
  let unsupported = false;
  const walk = (dir, prefix) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))) {
      const full = path.join(dir, entry.name);
      const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
      if (entry.isDirectory()) walk(full, rel);
      else if (entry.isFile()) files.push({ rel, full });
      else unsupported = true;
    }
  };
  walk(directory, '');
  if (unsupported) return null;
  const hash = crypto.createHash('sha256');
  for (const file of files.sort((a, b) => (a.rel < b.rel ? -1 : a.rel > b.rel ? 1 : 0))) {
    const bytes = fs.readFileSync(file.full);
    hash.update(file.rel, 'utf8');
    hash.update('\0');
    hash.update(String(bytes.length), 'utf8');
    hash.update('\0');
    hash.update(bytes);
    hash.update('\0');
  }
  return `sha256:${hash.digest('hex')}`;
}

// Canonical skill-set hash: SHA-256 over sorted `<skill-id>\0<canonicalSkillHash>\0`.
export function canonicalSkillSetHash(pairs) {
  const hash = crypto.createHash('sha256');
  for (const [skill, value] of pairs.slice().sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0))) {
    hash.update(skill, 'utf8');
    hash.update('\0');
    hash.update(value, 'utf8');
    hash.update('\0');
  }
  return `sha256:${hash.digest('hex')}`;
}

function parsePairs(args, flag) {
  const out = {};
  for (let i = 0; i < args.length; i++) {
    if (args[i] !== flag) continue;
    const value = args[i + 1] || '';
    const eq = value.indexOf('=');
    if (eq > 0) out[value.slice(0, eq)] = value.slice(eq + 1);
  }
  return out;
}

export function currentEnvironment() {
  const platform = process.platform;
  const os = platform === 'darwin' ? 'darwin' : platform === 'win32' ? 'windows' : platform === 'linux' ? 'linux' : 'other';
  const arch = process.arch === 'x64' ? 'x64' : process.arch === 'arm64' ? 'arm64' : 'other';
  return { os, arch, runtime: `node ${process.versions.node}`, runtimeMajor: process.versions.node.split('.')[0] };
}

export function evaluateDocument(doc, options = {}) {
  const asOf = options.asOf || doc.claim_policy?.as_of;
  const skillHashes = options.skillHashes || {};
  const evaluationHashes = options.evaluationHashes || {};
  const technologyMajors = options.technologyMajors || {};
  const environment = options.environment || currentEnvironment();
  return (doc.claims || []).map((claim) => {
    const skillSetHash = claim.skills?.length && claim.skills.every((skill) => skillHashes[skill])
      ? canonicalSkillSetHash(claim.skills.map((skill) => [skill, skillHashes[skill]]))
      : undefined;
    const effective = effectiveQualityStatus(claim, { asOf, skillHashes, evaluationHashes, technologyMajors, environment, skillSetHash });
    const revision = claim.skill_revision;
    let status = effective.status;
    let reason = effective.reason;
    const pathMissing = (revision && !skillHashes[revision.path]) || (claim.skills || []).some((skill) => !skillHashes[skill]);
    if (pathMissing && reason === null) { status = 'outdated'; reason = 'skill_path_missing'; }
    const wasActive = !claim.superseded_by && !claim.invalidated_by && !['outdated', 'unavailable', 'proposed', 'authored'].includes(claim.status);
    const needsAction = wasActive && (status === 'outdated' || effective.review_required === true);
    return { claim_id: claim.claim_id, declared: claim.status, effective: status, review_required: effective.review_required === true, reason, needs_action: needsAction };
  });
}

function main() {
  const args = process.argv.slice(2);
  const asOfIndex = args.indexOf('--as-of');
  const asOf = asOfIndex >= 0 ? args[asOfIndex + 1] : undefined;
  if (asOfIndex >= 0 && !isIsoDate(asOf)) {
    console.error('quality-staleness: --as-of requires a real YYYY-MM-DD value');
    process.exitCode = 2;
    return;
  }
  const catalog = loadCatalog();
  const ids = idsOf(catalog);
  const doc = readYaml(abs('catalog', 'quality.yaml'));
  const schemas = loadSchemas();
  const errors = schemaErrors(schemas.quality, doc);
  for (const error of validateQualityDocument(doc, ids, { asOf })) errors.push(error);
  if (errors.length) {
    console.error(`quality-staleness: ${errors.length} document error(s)`);
    for (const error of errors) console.error(`- ${error}`);
    process.exitCode = 2;
    return;
  }
  const skillHashes = {};
  const paths = new Set();
  for (const claim of doc.claims || []) {
    if (claim.skill_revision?.path) paths.add(claim.skill_revision.path);
    for (const skill of claim.skills || []) paths.add(`skills/${skill}`);
  }
  for (const skillPath of [...paths].sort()) {
    const hash = canonicalSkillHash(abs(skillPath));
    if (!hash) continue;
    skillHashes[skillPath] = hash;
    if (skillPath.startsWith('skills/')) skillHashes[skillPath.slice('skills/'.length)] = hash;
  }
  const rows = evaluateDocument(doc, {
    asOf,
    skillHashes,
    evaluationHashes: parsePairs(args, '--evaluation'),
    technologyMajors: parsePairs(args, '--technology')
  });
  if (args.includes('--json')) {
    console.log(JSON.stringify({ as_of: asOf || doc.claim_policy?.as_of || null, claims: rows }, null, 2));
  } else if (!rows.length) {
    console.log('quality-staleness: no claims to check');
  } else {
    for (const row of rows) console.log(`${row.claim_id}\t${row.declared}\t${row.effective}\t${row.reason || 'current'}${row.review_required ? '\treview-required' : ''}`);
  }
  process.exitCode = rows.some((row) => row.needs_action) ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
