import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { abs, read, loadCatalog, loadExternal, loadSchemas, schemaErrors, idsOf, reportErrors } from './lib/common.mjs';

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const COMMIT = /^[0-9a-f]{40}$/;
const DOCS = 'docs/external-recommendations.md';

export const isDate = (v) => {
  if (typeof v !== 'string' || !DATE.test(v)) return false;
  const d = new Date(v + 'T00:00:00Z');
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
};

const hasLicense = (x) => typeof x.license === 'string' && x.license.trim() !== '' && !/^(noassertion|unknown)$/i.test(x.license.trim());
const licenseLabel = (x) => (hasLicense(x) ? x.license.trim() : 'unknown');
const isRelativePath = (p) => typeof p === 'string' && p.length > 0 && !p.startsWith('/') && !p.split('/').includes('..');

function stringLeaves(value, out = []) {
  if (typeof value === 'string') out.push(value);
  else if (Array.isArray(value)) for (const item of value) stringLeaves(item, out);
  else if (value && typeof value === 'object') for (const item of Object.values(value)) stringLeaves(item, out);
  return out;
}

function appearsAsId(text, id) {
  const escaped = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(^|[^a-z0-9-])${escaped}([^a-z0-9-]|$)`).test(text);
}

function docsColumns(lines) {
  const header = lines.find((line) => /^\|\s*ID\s*\|/i.test(line.trim()));
  if (!header) return null;
  const columns = {};
  header.split('|').map((c) => c.trim()).forEach((name, i) => {
    if (name) columns[name.toLowerCase()] = i;
  });
  return columns;
}

function docsRowFor(lines, id, columns) {
  const idIndex = columns.id;
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed.startsWith('|')) continue;
    const cells = trimmed.split('|').map((c) => c.trim());
    if (cells.length <= idIndex) continue;
    if (cells[idIndex].replace(/`/g, '').trim() === id) return cells;
  }
  return null;
}

// The docs table is a view of the catalog; it must not drift from the record.
export function validateDocsSync(external, docsText) {
  const errors = [];
  const entries = Array.isArray(external?.external_skills) ? external.external_skills : [];
  const text = typeof docsText === 'string' ? docsText : '';
  const lines = text.split(/\r?\n/);
  const columns = docsColumns(lines);
  if (!columns) errors.push(`${DOCS}: no recommendations table found`);
  else for (const name of ['id', 'repository', 'selectors', 'applies to', 'license', 'reviewed', 'pinned commit']) {
    if (columns[name] === undefined) errors.push(`${DOCS}: recommendations table has no ${name} column`);
  }
  const cell = (row, name) => (columns?.[name] === undefined ? null : (row[columns[name]] || '').replace(/`/g, '').trim());
  for (const x of entries) {
    if (!x || typeof x.id !== 'string') continue;
    if (!appearsAsId(text, x.id)) {
      errors.push(`${DOCS}: missing external ID ${x.id}`);
      continue;
    }
    if (!columns) continue;
    const row = docsRowFor(lines, x.id, columns);
    if (!row) {
      errors.push(`${DOCS}: missing table row for external ID ${x.id}`);
      continue;
    }
    const expected = {
      repository: x.repository,
      selectors: (x.selectors || []).join(', '),
      'applies to': (x.applies_to || []).length ? x.applies_to.join(', ') : '-',
      license: licenseLabel(x),
      reviewed: x.reviewed_at,
      'pinned commit': typeof x.revision?.commit === 'string' ? x.revision.commit.slice(0, 12) : ''
    };
    for (const [name, want] of Object.entries(expected)) {
      const actual = cell(row, name);
      if (actual === null) continue;
      const same = name === 'license' ? actual.toLowerCase() === String(want).toLowerCase() : actual === String(want);
      if (!same) errors.push(`${DOCS}: ${name} for ${x.id} is "${actual}" but the catalog records "${want}"`);
    }
  }
  if (columns) {
    const known = new Set(entries.map((x) => x?.id).filter(Boolean));
    const rowsSeen = new Set();
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith('|')) continue;
      const cells = trimmed.split('|').map((c) => c.trim());
      const rowId = (cells[columns.id] || '').replace(/`/g, '').trim();
      if (!rowId || rowId.toLowerCase() === 'id' || /^-+$/.test(rowId)) continue;
      if (!known.has(rowId)) errors.push(`${DOCS}: table row ${rowId} is not in the catalog`);
      else if (rowsSeen.has(rowId)) errors.push(`${DOCS}: duplicate table row ${rowId}`);
      rowsSeen.add(rowId);
    }
  }
  const commits = new Set();
  for (const x of entries) {
    if (x && x.revision && typeof x.revision.commit === 'string' && COMMIT.test(x.revision.commit)) commits.add(x.revision.commit);
  }
  for (const commit of commits) {
    if (!text.includes(commit)) errors.push(`${DOCS}: pinned commit ${commit} is missing`);
  }
  return errors;
}

export function validateExternal(external, { catalogIds = new Set(), docsText = null, schemas = null } = {}) {
  const errors = [];
  const entries = external?.external_skills;
  if (!Array.isArray(entries) || entries.length === 0) {
    errors.push('external_skills must be a non-empty array');
    return errors;
  }
  const seen = new Set();
  for (const x of entries) {
    const id = x && typeof x.id === 'string' ? x.id : '(missing id)';
    if (schemas) {
      for (const err of schemaErrors(schemas['external-skills'], { schema_version: 1, external_skills: [x] })) errors.push(`${id}: ${err}`);
    }
    if (x && typeof x.id === 'string') {
      if (seen.has(x.id)) errors.push(`duplicate external id ${x.id}`);
      seen.add(x.id);
    }
    if (!x || typeof x !== 'object' || Array.isArray(x)) continue;

    for (const target of Array.isArray(x.applies_to) ? x.applies_to : []) {
      if (!catalogIds.has(target)) errors.push(`${id}: applies_to ${target} is not a catalog ID`);
    }
    if (x.enabled !== false) errors.push(`${id}: recommendations must be disabled by default`);
    // Scan every free-text field, including the new structured records.
    const installText = stringLeaves(x).join(' ');
    if (/curl|wget|npm\s+(install|i|add)|pnpm\s+(install|add|dlx)|yarn\s+add|git\s+clone|npx\s+/i.test(installText)) errors.push(`${id}: recommendation contains an install command`);

    // The pinned revision is the immutable anchor for everything else.
    const revision = x.revision;
    if (!revision || typeof revision !== 'object' || Array.isArray(revision)) {
      errors.push(`${id}: revision is required`);
    } else {
      if (!COMMIT.test(revision.commit || '')) errors.push(`${id}: revision.commit must be a full 40-character lowercase hex SHA`);
      if (revision.ref !== undefined && (typeof revision.ref !== 'string' || revision.ref.trim() === '')) errors.push(`${id}: revision.ref must be a non-empty string when present`);
      if (!isDate(revision.retrieved_at)) errors.push(`${id}: revision.retrieved_at must be a real YYYY-MM-DD date`);
    }

    // Every selector must have exactly one recorded path, and paths must be relative and unique.
    const selectors = Array.isArray(x.selectors) ? x.selectors : [];
    if (!Array.isArray(x.selector_paths)) {
      errors.push(`${id}: selector_paths is required`);
    } else {
      const selectorPaths = x.selector_paths;
      const names = selectorPaths.map((p) => p && p.name);
      const values = selectorPaths.map((p) => p && p.path);
      if (new Set(names).size !== names.length) errors.push(`${id}: selector_paths names must be unique`);
      if (new Set(values).size !== values.length) errors.push(`${id}: selector_paths paths must be unique`);
      const missing = selectors.filter((s) => !names.includes(s));
      const extra = names.filter((n) => !selectors.includes(n));
      if (missing.length || extra.length) {
        errors.push(`${id}: selector_paths names must equal selectors (missing: ${missing.join(', ') || 'none'}; unexpected: ${extra.map(String).join(', ') || 'none'})`);
      }
      for (const p of selectorPaths) {
        if (!p || typeof p !== 'object') continue;
        if (!isRelativePath(p.path)) errors.push(`${id}: selector path ${String(p.path)} must be a relative path without .. segments`);
      }
    }

    // License evidence must never appear stronger than it is.
    const evidence = Array.isArray(x.license_evidence) ? x.license_evidence : [];
    if (hasLicense(x)) {
      if (evidence.length === 0) {
        errors.push(`${id}: recorded license ${x.license} requires non-empty license_evidence`);
      } else if (!['repository', 'skill'].includes(x.license_scope) || !evidence.some((e) => e && e.scope === x.license_scope)) {
        errors.push(`${id}: recorded license requires license_evidence with matching scope (${String(x.license_scope)})`);
      }
      if (x.license_unresolved != null) errors.push(`${id}: license_unresolved must be absent when a license is recorded`);
    } else {
      if (evidence.length > 0) errors.push(`${id}: a null license must not carry license_evidence`);
      if (x.license_scope !== 'unknown') errors.push(`${id}: unknown or unasserted license requires license_scope unknown`);
      if (x.per_skill_license_checked) errors.push(`${id}: cannot claim a per-skill license check without a recorded license`);
      const unresolved = x.license_unresolved;
      if (!unresolved || typeof unresolved !== 'object' || Array.isArray(unresolved)) {
        errors.push(`${id}: a null license requires license_unresolved`);
      } else {
        if (typeof unresolved.reason !== 'string' || unresolved.reason.trim().length < 10) errors.push(`${id}: license_unresolved.reason must be at least 10 characters`);
        if (typeof unresolved.next_action !== 'string' || unresolved.next_action.trim().length < 10) errors.push(`${id}: license_unresolved.next_action must be at least 10 characters`);
        if (!isDate(unresolved.checked_at)) errors.push(`${id}: license_unresolved.checked_at must be a real YYYY-MM-DD date`);
      }
    }
    if (x.per_skill_license_checked && !evidence.some((e) => e && e.scope === 'skill')) {
      errors.push(`${id}: per_skill_license_checked requires license_evidence with scope skill`);
    }
    if (x.per_skill_license_checked && x.license_scope !== 'skill') errors.push(`${id}: per_skill_license_checked requires license_scope skill`);
    if (Array.isArray(x.unverified)) {
      for (const note of x.unverified) if (typeof note !== 'string' || note.trim() === '') errors.push(`${id}: unverified entries must be non-empty strings`);
    }

    if (!x.reviewed_at && x.license) {
      if (!/historical|inventory|not.*verified|unverified/i.test(x.evidence)) errors.push(`${id}: license without review evidence`);
    }
    // Verification dates.
    for (const field of ['last_verified', 'review_after']) {
      const value = x[field];
      if (value !== null && value !== undefined && !isDate(value)) errors.push(`${id}: ${field} must be a real YYYY-MM-DD date`);
    }
    if (isDate(x.last_verified) && isDate(x.review_after)) {
      const days = (Date.parse(x.review_after + 'T00:00:00Z') - Date.parse(x.last_verified + 'T00:00:00Z')) / 86400000;
      if (days !== 90) errors.push(`${id}: review_after must be exactly 90 days after last_verified (found ${days})`);
    }
    if (x.reviewed_at && x.last_verified && x.reviewed_at !== x.last_verified) errors.push(`${id}: last_verified should match reviewed_at`);
    // Repository grouping must be derivable from the repository, not free text.
    const expectedGroup = typeof x.repository === 'string' ? x.repository.replace('https://github.com/', '').replace('/', '-').toLowerCase() : null;
    if (x.repository_group !== expectedGroup) errors.push(`${id}: repository_group should be ${expectedGroup}`);
    // A moved or rechecking selector must say so in its evidence.
    if (['moved', 'needs-recheck'].includes(x.selector_status)) {
      if (!/moved|recheck|re-verif/i.test(x.evidence) || /\b(not|no)\s+(moved|recheck)/i.test(x.evidence)) errors.push(`${id}: ${x.selector_status} selector needs positive evidence of the change`);
    }
  }
  if (docsText !== null) errors.push(...validateDocsSync(external, docsText));
  return errors;
}

function main() {
  const errors = [];
  const schemas = loadSchemas();
  const catalog = loadCatalog();
  const external = loadExternal();
  let docsText = null;
  try {
    docsText = read(abs('docs', 'external-recommendations.md'));
  } catch {
    errors.push(`${DOCS} is missing`);
  }
  errors.push(...validateExternal(external, { catalogIds: idsOf(catalog), docsText, schemas }));
  reportErrors('external', errors);
  if (errors.length) process.exit(1);
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) main();
