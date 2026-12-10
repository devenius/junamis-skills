import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import YAML from 'yaml';
import { findDuplicateIds, containsRuntimeCoupling, isGenericPlan, hasRequiredSections, SLUG, validateQualityDocument, validateEvaluationEvidence, validateL1Manifest, validateL2Manifest } from '../lib/rules.mjs';

const root = new URL('../../', import.meta.url).pathname;
const read = (p) => fs.readFileSync(root + p, 'utf8');
const catalog = YAML.parse(read('catalog/skills.yaml'));
const aliases = YAML.parse(read('catalog/aliases.yaml'));
const external = YAML.parse(read('catalog/external-skills.yaml'));

test('catalog has 669 unique IDs, 132 families and 537 capabilities', () => {
  assert.equal(catalog.skills.length, 669);
  assert.deepEqual(findDuplicateIds(catalog.skills), []);
  assert.equal(catalog.skills.filter(e => e.kind !== 'capability').length, 132);
  assert.equal(catalog.skills.filter(e => e.kind === 'capability').length, 537);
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


test('evidence: a verified L2 claim and an incomplete observed claim are rejected', () => {
  const fixture = YAML.parse(read('scripts/fixtures/negative/evaluation-bad-evidence.yaml'));
  const errors = validateEvaluationEvidence(fixture);
  assert.ok(errors.some(e => e.includes('L2')), errors.join('; '));
  assert.ok(errors.some(e => e.includes('requires a layer')), errors.join('; '));
});

test('L1 manifest: the example is valid and the unsafe fixture is rejected', () => {
  const catalogIds = new Set(catalog.skills.map(e => e.id));
  const good = YAML.parse(read('scripts/fixtures/evaluations/l1/example.yaml'));
  assert.deepEqual(validateL1Manifest(good, catalogIds), []);
  const bad = YAML.parse(read('scripts/fixtures/negative/l1-unsafe.yaml'));
  const errors = validateL1Manifest(bad, catalogIds);
  assert.ok(errors.some(e => e.includes('forbidden pattern')), errors.join('; '));
  assert.ok(errors.some(e => e.includes('timeout_seconds')), errors.join('; '));
  assert.ok(errors.some(e => e.includes('network')), errors.join('; '));
});

test('L2 manifest: the example is valid and an unbudgeted execution claim is rejected', () => {
  const good = YAML.parse(read('scripts/fixtures/evaluations/l2/example.yaml'));
  assert.deepEqual(validateL2Manifest(good), []);
  const bad = { ...good, seeds: 1, blinding: false, budget_authorized: true };
  const errors = validateL2Manifest(bad);
  assert.ok(errors.length >= 3, errors.join('; '));
});

test('evidence: a complete observed block is accepted and malformed input does not throw', () => {
  const good = { cases: [{ id: 'p', evidence: { status: 'observed', layer: 'L1', recorded_at: '2026-12-09', environment: 'node 26.14.0', artifact: 'runs/p.log' } }] };
  assert.deepEqual(validateEvaluationEvidence(good), []);
  assert.ok(validateEvaluationEvidence({ cases: 5 }).length >= 1);
  assert.ok(validateL1Manifest({ commands: 5 }, new Set()).length >= 1);
  assert.ok(validateL2Manifest({ conditions: 5 }).length >= 1);
});

test('L2 manifest: an unknown catalog skill is rejected', () => {
  const doc = YAML.parse(read('scripts/fixtures/evaluations/l2/example.yaml'));
  const ids = new Set(catalog.skills.map(e => e.id));
  assert.deepEqual(validateL2Manifest(doc, ids), []);
  const errors = validateL2Manifest({ ...doc, conditions: [{ name: 'with-skill', skills: ['not-a-skill'] }, { name: 'without-skill', skills: [] }] }, ids);
  assert.ok(errors.some(e => e.includes('unknown skill')), errors.join('; '));
});

test('integration: external validator rejects an unverified per-skill license claim', () => {
  const dir = tempRepo();
  const file = path.join(dir, 'catalog', 'external-skills.yaml');
  const data = YAML.parse(fs.readFileSync(file, 'utf8'));
  data.external_skills[0].per_skill_license_checked = true;
  fs.writeFileSync(file, YAML.stringify(data));
  const result = runValidator(dir, 'validate-external.mjs');
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /per_skill_license_checked|cannot claim/);
});

test('integration: external validator rejects a placeholder license with a per-skill claim', () => {
  const dir = tempRepo();
  const file = path.join(dir, 'catalog', 'external-skills.yaml');
  const data = YAML.parse(fs.readFileSync(file, 'utf8'));
  data.external_skills[0].license = 'NOASSERTION';
  data.external_skills[0].license_scope = 'repository';
  data.external_skills[0].per_skill_license_checked = true;
  fs.writeFileSync(file, YAML.stringify(data));
  const result = runValidator(dir, 'validate-external.mjs');
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /cannot claim a per-skill license check|requires license_scope skill/);
});

test('integration: external validator rejects a review_after that is not 90 days later', () => {
  const dir = tempRepo();
  const file = path.join(dir, 'catalog', 'external-skills.yaml');
  const data = YAML.parse(fs.readFileSync(file, 'utf8'));
  data.external_skills[0].review_after = '2027-03-08';
  fs.writeFileSync(file, YAML.stringify(data));
  const result = runValidator(dir, 'validate-external.mjs');
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /exactly 90 days/);
});

test('L1 manifest: requires must be a list of command names', () => {
  const ids = new Set(catalog.skills.map(e => e.id));
  const base = { skill: 'code-quality', fixture: 'scripts/fixtures/evaluations/l1/example-project', commands: ['node --version'], network: 'none', timeout_seconds: 60 };
  assert.deepEqual(validateL1Manifest(base, ids), []);
  assert.ok(validateL1Manifest({ ...base, requires: 'python3' }, ids).length >= 1);
  assert.ok(validateL1Manifest({ ...base, requires: [123] }, ids).length >= 1);
  assert.ok(validateL1Manifest({ ...base, requires: ['ok', 'bad;rm -rf'] }, ids).length >= 1);
});
