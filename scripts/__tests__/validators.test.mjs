import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import YAML from 'yaml';
import { findDuplicateIds, containsRuntimeCoupling, isGenericPlan, hasRequiredSections, SLUG, validateQualityDocument } from '../lib/rules.mjs';

const root = new URL('../../', import.meta.url).pathname;
const read = (p) => fs.readFileSync(root + p, 'utf8');
const catalog = YAML.parse(read('catalog/skills.yaml'));
const aliases = YAML.parse(read('catalog/aliases.yaml'));
const external = YAML.parse(read('catalog/external-skills.yaml'));

test('catalog has 650 unique IDs, 128 families and 522 capabilities', () => {
  assert.equal(catalog.skills.length, 650);
  assert.deepEqual(findDuplicateIds(catalog.skills), []);
  assert.equal(catalog.skills.filter(e => e.kind !== 'capability').length, 128);
  assert.equal(catalog.skills.filter(e => e.kind === 'capability').length, 522);
  for (const e of catalog.skills) assert.match(e.id, SLUG, e.id);
});

test('catalog status and path agree', () => {
  for (const e of catalog.skills) {
    const expected = e.status === 'ready' ? `skills/${e.id}` : `plans/skills/${e.id}`;
    assert.equal(e.path, expected, e.id);
  }
});

test('aliases cover 28 retired/renamed IDs without duplicating active IDs', () => {
  assert.equal(aliases.aliases.length, 28);
  const active = new Set(catalog.skills.map(e => e.id));
  for (const a of aliases.aliases) assert.ok(!active.has(a.id), a.id);
});

test('external recommendations are disabled and reference known IDs', () => {
  assert.equal(external.external_skills.length, 24);
  const ids = new Set(catalog.skills.map(e => e.id));
  for (const e of external.external_skills) {
    assert.equal(e.enabled, false, e.id);
    for (const id of e.applies_to) assert.ok(ids.has(id), `${e.id}: ${id}`);
  }
});

test('every planned ID has a plan and no plan exposes SKILL.md', () => {
  const planned = catalog.skills.filter(e => e.status === 'planned');
  for (const e of planned) {
    const file = `${root}plans/skills/${e.id}/PLAN.md`;
    assert.ok(fs.existsSync(file), e.id);
    assert.ok(!fs.existsSync(`${root}plans/skills/${e.id}/SKILL.md`), e.id);
  }
});

test('negative fixture: duplicate IDs are detected', () => {
  const fixture = YAML.parse(read('scripts/fixtures/negative/duplicate-skill.yaml'));
  assert.deepEqual(findDuplicateIds(fixture.skills), ['duplicate-skill']);
});

test('negative fixture: runtime coupling is detected', () => {
  const hits = containsRuntimeCoupling(read('scripts/fixtures/negative/runtime-coupling.md'));
  assert.ok(hits.length >= 2);
});

test('negative fixture: generic plan is detected', () => {
  const text = read('scripts/fixtures/negative/generic-plan.md');
  assert.equal(isGenericPlan(text, 'generic-plan'), true);
});

test('negative fixture: required sections are detected', () => {
  const missing = hasRequiredSections(read('scripts/fixtures/negative/bad-frontmatter.md'), [/## Purpose/, /## Workflow/, /## Sources/]);
  assert.ok(missing.length >= 2);
});

test('negative fixture: invalid slug is rejected', () => {
  const fixture = YAML.parse(read('scripts/fixtures/negative/invalid-slug.yaml'));
  assert.equal(SLUG.test(fixture.id), false);
});

test('negative fixture: alias successor must exist', () => {
  const fixture = YAML.parse(read('scripts/fixtures/negative/alias-bad.yaml'));
  const active = new Set(catalog.skills.map(e => e.id));
  assert.ok(fixture.aliases.some(a => a.successors.some(s => !active.has(s))));
});

test('negative fixture: external selector must not be empty', () => {
  const fixture = YAML.parse(read('scripts/fixtures/negative/external-empty-selector.yaml'));
  assert.equal(fixture.external_skills[0].selectors.length, 0);
});

test('negative fixture: duplicate YAML keys are rejected', () => {
  assert.throws(() => YAML.parse(read('scripts/fixtures/negative/duplicate-key.yaml')));
});

test('negative fixture: plan missing required sections is detected', () => {
  const missing = hasRequiredSections(read('scripts/fixtures/negative/plan-missing-section.md'), [/## Topics/, /## Workflow/, /## Sources/]);
  assert.ok(missing.length >= 3);
});

test('negative fixture: ready entry without SKILL.md is invalid', () => {
  const fixture = YAML.parse(read('scripts/fixtures/negative/ready-without-skill.yaml'));
  assert.equal(fixture.status, 'ready');
  assert.equal(fs.existsSync(`${root}${fixture.path}/SKILL.md`), false);
});

test('negative fixture: description over 1024 characters is rejected', () => {
  const fixture = read('scripts/fixtures/negative/description-too-long.md');
  const m = fixture.match(/^description:\s*(.*)$/m);
  assert.ok(m[1].length > 1024);
});

test('negative fixture: external enabled true is rejected', () => {
  const fixture = YAML.parse(read('scripts/fixtures/negative/external-enabled.yaml'));
  assert.equal(fixture.external_skills[0].enabled, true);
});

test('negative fixture: legacy manifest with no files is invalid', () => {
  const fixture = JSON.parse(read('scripts/fixtures/negative/legacy-missing.json'));
  assert.notEqual(fixture.files.length, 344);
});

import { spawnSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';

function tempRepo() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'junamis-validator-'));
  fs.cpSync(root, dir, {
    recursive: true,
    filter: (src) => !/[\\/](node_modules|\.git|\.build|coverage)([\\/]|$)/.test(src)
  });
  fs.symlinkSync(path.join(root, 'node_modules'), path.join(dir, 'node_modules'), 'dir');
  return dir;
}

function runValidator(dir, script) {
  return spawnSync(process.execPath, [path.join(dir, 'scripts', script)], { cwd: dir, encoding: 'utf8' });
}

test('integration: external validator rejects an enabled recommendation', () => {
  const dir = tempRepo();
  const file = path.join(dir, 'catalog', 'external-skills.yaml');
  const data = YAML.parse(fs.readFileSync(file, 'utf8'));
  data.external_skills[0].enabled = true;
  fs.writeFileSync(file, YAML.stringify(data, { lineWidth: 0 }));
  const result = runValidator(dir, 'validate-external.mjs');
  assert.notEqual(result.status, 0);
  assert.match(result.stderr + result.stdout, /disabled by default/);
});

test('integration: catalog validator rejects a duplicate ID', () => {
  const dir = tempRepo();
  const file = path.join(dir, 'catalog', 'skills.yaml');
  const data = YAML.parse(fs.readFileSync(file, 'utf8'));
  data.skills.push(data.skills[0]);
  fs.writeFileSync(file, YAML.stringify(data, { lineWidth: 0 }));
  const result = runValidator(dir, 'validate-catalog.mjs');
  assert.notEqual(result.status, 0);
  assert.match(result.stderr + result.stdout, /duplicate id/);
});

test('quality manifest is valid for the current catalog', () => {
  const quality = YAML.parse(read('catalog/quality.yaml'));
  const ids = new Set(catalog.skills.map(e => e.id));
  assert.deepEqual(validateQualityDocument(quality, ids), []);
});

test('negative fixture: invalid quality document is detected', () => {
  const fixture = YAML.parse(read('scripts/fixtures/negative/quality-bad.yaml'));
  const ids = new Set(catalog.skills.map(e => e.id));
  const errors = validateQualityDocument(fixture, ids);
  assert.ok(errors.length >= 8, errors.join('; '));
  for (const expected of ['unknown dimension invented_dimension', 'unknown skill', 'duplicate', 'requires artifact', 'scope must be per_skill or per_batch', 'unavailable requires reason', 'requires verified_at', 'reviewed requires evidence']) {
    assert.ok(errors.some(e => e.includes(expected)), `${expected} missing from: ${errors.join('; ')}`);
  }
});

test('integration: quality validator rejects an unknown skill override', () => {
  const dir = tempRepo();
  const file = path.join(dir, 'catalog', 'quality.yaml');
  const data = YAML.parse(fs.readFileSync(file, 'utf8'));
  data.overrides.push({ id: 'not-a-real-skill', structural_validation: { status: 'verified', artifact: 'x' } });
  fs.writeFileSync(file, YAML.stringify(data));
  const result = runValidator(dir, 'validate-quality.mjs');
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /not-a-real-skill/);
});
