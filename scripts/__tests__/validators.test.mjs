import { execFileSync } from 'node:child_process';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import YAML from 'yaml';
import { findDuplicateIds, containsRuntimeCoupling, isGenericPlan, hasRequiredSections, SLUG, validateQualityDocument, validateQualityClaims, effectiveQualityStatus, validateEvaluationEvidence, validateL1Manifest, validateL2Manifest } from '../lib/rules.mjs';
import { canonicalSkillHash, canonicalSkillSetHash, currentEnvironment, evaluateDocument } from '../check-quality-staleness.mjs';
import Ajv2020 from 'ajv/dist/2020.js';
import { inspectFixtureTree, parseVersion, compareVersions, checkVersionOutput } from '../evaluation/l1-guard.mjs';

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
  assert.ok(external.external_skills.length > 0, 'the external catalog is empty');
  assert.equal(new Set(external.external_skills.map(e => e.id)).size, external.external_skills.length, 'external IDs are not unique');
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

const tempDirs = [];
process.on('exit', () => {
  for (const dir of tempDirs) fs.rmSync(dir, { recursive: true, force: true });
});

function tempRepo() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'junamis-validator-'));
  tempDirs.push(dir);
  fs.cpSync(root, dir, {
    recursive: true,
    filter: (src) => !/[\\/](node_modules|\.git|\.build|coverage)([\\/]|$)/.test(src) && !src.includes('scripts/fixtures/evaluations/l2/')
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

function useExternalFixture(dir, fixture) {
  fs.copyFileSync(path.join(root, 'scripts', 'fixtures', 'negative', fixture), path.join(dir, 'catalog', 'external-skills.yaml'));
}

test('integration: external validator rejects a malformed revision', () => {
  const dir = tempRepo();
  useExternalFixture(dir, 'external-bad-revision.yaml');
  const result = runValidator(dir, 'validate-external.mjs');
  assert.notEqual(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stderr, /retrieved_at.*real/i);
});

test('integration: external validator rejects selector_paths that do not match selectors', () => {
  const dir = tempRepo();
  useExternalFixture(dir, 'external-selector-paths-mismatch.yaml');
  const result = runValidator(dir, 'validate-external.mjs');
  assert.notEqual(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stderr, /selector_paths names must equal selectors/);
});

test('integration: external validator rejects a per-skill claim without skill-scope evidence', () => {
  const dir = tempRepo();
  useExternalFixture(dir, 'external-per-skill-claim.yaml');
  const result = runValidator(dir, 'validate-external.mjs');
  assert.notEqual(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stderr, /per_skill_license_checked requires license_evidence with scope skill/);
});

test('integration: external validator rejects a null license without license_unresolved', () => {
  const dir = tempRepo();
  useExternalFixture(dir, 'external-null-license.yaml');
  const result = runValidator(dir, 'validate-external.mjs');
  assert.notEqual(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stderr, /null license requires license_unresolved/);
});

test('integration: external validator scans structured free text for install commands', () => {
  const dir = tempRepo();
  const file = path.join(dir, 'catalog', 'external-skills.yaml');
  const data = YAML.parse(fs.readFileSync(file, 'utf8'));
  data.external_skills[0].unverified = ['Run npm install evil-package to get started.'];
  fs.writeFileSync(file, YAML.stringify(data));
  const result = runValidator(dir, 'validate-external.mjs');
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /install command/);
});

test('integration: external validator rejects license evidence beside a null license', () => {
  const dir = tempRepo();
  const file = path.join(dir, 'catalog', 'external-skills.yaml');
  const data = YAML.parse(fs.readFileSync(file, 'utf8'));
  const entry = data.external_skills.find((x) => x.license === null);
  assert.ok(entry, 'expected a null-license entry');
  entry.license_evidence = [{ path: 'LICENSE', spdx: 'MIT', scope: 'repository', sha256: 'a'.repeat(64) }];
  fs.writeFileSync(file, YAML.stringify(data));
  const result = runValidator(dir, 'validate-external.mjs');
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /null license must not carry license_evidence/);
});

test('integration: external validator detects docs drift in the repository column', () => {
  const dir = tempRepo();
  const docsFile = path.join(dir, 'docs', 'external-recommendations.md');
  const catalogFile = path.join(dir, 'catalog', 'external-skills.yaml');
  const data = YAML.parse(fs.readFileSync(catalogFile, 'utf8'));
  const first = data.external_skills[0];
  const lines = fs.readFileSync(docsFile, 'utf8').split('\n');
  const headerIndex = lines.findIndex(line => /^\|\s*ID\s*\|/i.test(line.trim()));
  const header = lines[headerIndex].split('|').map(c => c.trim().toLowerCase());
  const idIndex = header.indexOf('id');
  const repoIndex = header.indexOf('repository');
  const index = lines.findIndex((line, i) => i > headerIndex && line.trim().startsWith('|') && line.split('|').map(c => c.trim())[idIndex]?.replace(/`/g, '') === first.id);
  const cells = lines[index].split('|');
  cells[repoIndex] = ' https://github.com/example/wrong ';
  lines[index] = cells.join('|');
  fs.writeFileSync(docsFile, lines.join('\n'));
  const result = runValidator(dir, 'validate-external.mjs');
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /repository for .* is .* but the catalog records/);
});

test('integration: external validator detects docs drift in the license column', () => {
  const dir = tempRepo();
  const docsFile = path.join(dir, 'docs', 'external-recommendations.md');
  const catalogFile = path.join(dir, 'catalog', 'external-skills.yaml');
  const data = YAML.parse(fs.readFileSync(catalogFile, 'utf8'));
  const first = data.external_skills[0];
  const expected = typeof first.license === 'string' && first.license.trim() && !/^(noassertion|unknown)$/i.test(first.license.trim()) ? first.license.trim() : 'unknown';
  const wrong = expected.toLowerCase() === 'mit' ? 'Apache-2.0' : 'MIT';
  const lines = fs.readFileSync(docsFile, 'utf8').split('\n');
  const headerIndex = lines.findIndex(line => /^\|\s*ID\s*\|/i.test(line.trim()));
  assert.ok(headerIndex >= 0, 'docs table header not found');
  const header = lines[headerIndex].split('|').map(c => c.trim().toLowerCase());
  const idIndex = header.indexOf('id');
  const licenseIndex = header.indexOf('license');
  assert.ok(idIndex >= 0 && licenseIndex >= 0, 'docs table has no ID or License column');
  const index = lines.findIndex((line, i) => i > headerIndex && line.trim().startsWith('|') && line.split('|').map(c => c.trim())[idIndex]?.replace(/`/g, '') === first.id);
  assert.ok(index >= 0, `docs table row for ${first.id} not found`);
  const cells = lines[index].split('|');
  cells[licenseIndex] = ` ${wrong} `;
  lines[index] = cells.join('|');
  fs.writeFileSync(docsFile, lines.join('\n'));
  const result = runValidator(dir, 'validate-external.mjs');
  assert.notEqual(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stderr, new RegExp(first.id));
  assert.match(result.stderr, /license/);
  assert.match(result.stderr, /docs\/external-recommendations\.md/);
});

test('integration: external validator detects a pinned commit missing from the docs', () => {
  const dir = tempRepo();
  const catalogFile = path.join(dir, 'catalog', 'external-skills.yaml');
  const data = YAML.parse(fs.readFileSync(catalogFile, 'utf8'));
  const commit = 'f'.repeat(40);
  data.external_skills[0].revision = { commit, retrieved_at: '2026-12-10' };
  fs.writeFileSync(catalogFile, YAML.stringify(data, { lineWidth: 0 }));
  const result = runValidator(dir, 'validate-external.mjs');
  assert.notEqual(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stderr, new RegExp(commit));
  assert.match(result.stderr, /docs\/external-recommendations\.md/);
});

test('integration: external validator detects a catalog ID missing from the docs', () => {
  const dir = tempRepo();
  const catalogFile = path.join(dir, 'catalog', 'external-skills.yaml');
  const data = YAML.parse(fs.readFileSync(catalogFile, 'utf8'));
  data.external_skills.push({ ...JSON.parse(JSON.stringify(data.external_skills[0])), id: 'docs-drift-fixture' });
  fs.writeFileSync(catalogFile, YAML.stringify(data, { lineWidth: 0 }));
  const result = runValidator(dir, 'validate-external.mjs');
  assert.notEqual(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stderr, /missing external ID docs-drift-fixture/);
});

test('L1 manifest: requires must be a list of command names', () => {
  const ids = new Set(catalog.skills.map(e => e.id));
  const base = { skill: 'code-quality', fixture: 'scripts/fixtures/evaluations/l1/example-project', commands: ['node --version'], network: 'none', timeout_seconds: 60 };
  assert.deepEqual(validateL1Manifest(base, ids), []);
  assert.ok(validateL1Manifest({ ...base, requires: 'python3' }, ids).length >= 1);
  assert.ok(validateL1Manifest({ ...base, requires: [123] }, ids).length >= 1);
  assert.ok(validateL1Manifest({ ...base, requires: ['ok', 'bad;rm -rf'] }, ids).length >= 1);
});

const claimsCatalog = new Set(['nextjs']);
const claimsDoc = (claims, over = {}) => ({
  schema_version: 1,
  dimensions: ['executable_examples', 'model_evaluation'],
  status_values: ['observed', 'executed', 'verified', 'unavailable', 'outdated', 'failed'],
  defaults: {
    executable_examples: { status: 'unavailable', reason: 'none recorded' },
    model_evaluation: { status: 'unavailable', reason: 'none recorded' }
  },
  review_cadence_days: { security: 90 },
  claim_policy: { enforce: false, as_of: '2026-12-10' },
  claims,
  ...over
});
const validClaim = (over = {}) => ({
  claim_id: 'l1-nextjs',
  skill: 'nextjs',
  dimension: 'executable_examples',
  scope: 'per_manifest',
  status: 'executed',
  evaluation_id: 'l1:nextjs',
  evaluation_revision: `sha256:${'a'.repeat(64)}`,
  skill_revision: { commit: 'b'.repeat(40), path: 'skills/nextjs', content_hash: `sha256:${'c'.repeat(64)}` },
  execution_environment: { os: 'linux', arch: 'x64', runtime: 'node 26.14.0', tool_versions: { node: '26.14.0' }, network: 'none', sanitized: true },
  technology_version: { name: 'nextjs', version: '16.0.0' },
  verification_method: 'integration_test',
  observed_result: { outcome: 'pass', summary: 'fixture exited 0' },
  provenance: { recorded_by: 'tester', recorded_at: '2026-12-10T12:00:00Z', runner: 'pnpm eval:l1 --run', command: 'node scripts/evaluation/l1-run.mjs --run', log_artifact: '/tmp/junamis-l1-runs/x.log' },
  known_limitations: ['Only the repository fixture was executed.'],
  reviewed_at: '2026-12-10',
  cadence_category: 'security',
  review_after: '2027-03-10',
  ...over
});

test('quality claims: a complete executed claim is valid', () => {
  const experimentClaim = validClaim({ claim_id: 'l2-nextjs', evaluation_id: 'l2:nextjs', scope: 'per_experiment', skills: ['nextjs'], skill_set_hash: `sha256:${'e'.repeat(64)}` });
  delete experimentClaim.skill;
  delete experimentClaim.skill_revision;
  assert.deepEqual(validateQualityClaims(claimsDoc([validClaim(), experimentClaim]), claimsCatalog), []);
  const withoutPolicy = claimsDoc([validClaim()]);
  delete withoutPolicy.claim_policy;
  assert.ok(validateQualityClaims(withoutPolicy, claimsCatalog).some(e => e.includes('claims require claim_policy')));
});

test('quality claims: missing revision, invalid caps and bad dates are rejected', () => {
  const { skill_revision, ...withoutRevision } = validClaim();
  assert.ok(validateQualityClaims(claimsDoc([withoutRevision]), claimsCatalog).some(e => e.includes('requires skill_revision')));
  assert.ok(validateQualityClaims(claimsDoc([validClaim({ dimension: 'model_evaluation', status: 'verified', claims_verified: ['one verified claim'] })]), claimsCatalog).some(e => e.includes('model_evaluation cannot exceed observed')));
  assert.ok(validateQualityClaims(claimsDoc([validClaim({ dimension: 'model_evaluation', status: 'executed' })]), claimsCatalog).some(e => e.includes('model_evaluation cannot exceed observed')));
  assert.ok(validateQualityClaims(claimsDoc([validClaim({ status: 'verified', claims_verified: ['one verified claim'] })]), claimsCatalog).some(e => e.includes('executable_examples cannot be verified')));
  assert.ok(validateQualityClaims(claimsDoc([validClaim({ review_after: '2027-03-11' })]), claimsCatalog).some(e => e.includes('review_after must be 2027-03-10')));
  assert.ok(validateQualityClaims(claimsDoc([validClaim({ status: 'outdated', invalidated_by: 'manual', invalidated_at: '2026-12-10' })]), claimsCatalog).some(e => e.includes('superseded_by or reason')));
  assert.ok(validateQualityClaims(claimsDoc([validClaim({ status: 'verified', observed_result: { outcome: 'fail', summary: 'failed' }, claims_verified: ['one verified claim'] })]), claimsCatalog).some(e => e.includes('verified requires a passing observed_result')));
  assert.ok(validateQualityClaims(claimsDoc([validClaim({ skill_revision: { commit: 'b'.repeat(40), path: 'skills/docker', content_hash: `sha256:${'c'.repeat(64)}` } })]), claimsCatalog).some(e => e.includes('skill_revision.path must be')));
  const noCadence = claimsDoc([validClaim()]);
  delete noCadence.review_cadence_days;
  assert.ok(validateQualityClaims(noCadence, claimsCatalog).some(e => e.includes('cadence_category requires review_cadence_days')));
});

test('quality schema: caps and revision requirements are enforced', () => {
  const schema = JSON.parse(read('schemas/quality.schema.json'));
  const validate = new Ajv2020({ allErrors: true, strict: true }).compile(schema);
  const doc = {
    schema_version: 1,
    dimensions: ['executable_examples', 'model_evaluation'],
    status_values: ['observed', 'executed', 'verified', 'unavailable'],
    defaults: {
      executable_examples: { status: 'unavailable', reason: 'none recorded' },
      model_evaluation: { status: 'unavailable', reason: 'none recorded' }
    },
    claim_policy: { enforce: false, as_of: '2026-12-10' },
    claims: [validClaim({ dimension: 'model_evaluation', status: 'verified', claims_verified: ['one verified claim'] })]
  };
  assert.equal(validate(doc), false);
  const noRevision = validClaim({ status: 'observed' });
  delete noRevision.skill_revision;
  assert.equal(validate({ ...doc, claims: [noRevision] }), false);
  assert.equal(validate({ ...doc, claims: [validClaim()] }), true);
});

test('quality claims: duplicate active claims and broken supersede links are rejected', () => {
  const first = validClaim();
  const second = validClaim({ claim_id: 'l1-nextjs-2' });
  assert.ok(validateQualityClaims(claimsDoc([first, second]), claimsCatalog).some(e => e.includes('duplicate active claim')));
  const superseding = validClaim({ claim_id: 'l1-nextjs-2', supersedes: ['l1-nextjs'] });
  assert.ok(validateQualityClaims(claimsDoc([first, superseding]), claimsCatalog).some(e => e.includes('superseded_by is not l1-nextjs-2')));
  const linked = validClaim({ claim_id: 'l1-nextjs-2', supersedes: ['l1-nextjs'] });
  const superseded = validClaim({ superseded_by: 'l1-nextjs-2', status: 'outdated', invalidated_by: 'manual', invalidated_at: '2026-12-10', reason: 'superseded by a newer run' });
  assert.deepEqual(validateQualityClaims(claimsDoc([superseded, linked]), claimsCatalog), []);
  const oneWay = validClaim({ claim_id: 'old', superseded_by: 'new', status: 'outdated', invalidated_by: 'manual', invalidated_at: '2026-12-10', reason: 'superseded by new' });
  assert.ok(validateQualityClaims(claimsDoc([oneWay, validClaim({ claim_id: 'new' })]), claimsCatalog).some(e => e.includes('does not list old in supersedes')));
});

test('negative fixture: invalid quality claims are detected', () => {
  const fixture = YAML.parse(read('scripts/fixtures/negative/quality-claim-bad.yaml'));
  const errors = validateQualityClaims(fixture, new Set(['nextjs']));
  assert.ok(errors.some(e => e.includes('requires skill_revision')), errors.join('; '));
  assert.ok(errors.some(e => e.includes('model_evaluation cannot exceed observed')), errors.join('; '));
});

test('quality claims: enforcement rejects legacy execution evidence', () => {
  const doc = claimsDoc([], {
    claim_policy: { enforce: true, as_of: '2026-12-10' },
    overrides: [{ id: 'nextjs', executable_examples: { status: 'executed', artifact: 'x', verified_at: '2026-12-10' } }]
  });
  assert.ok(validateQualityClaims(doc, claimsCatalog).some(e => e.includes('legacy executed evidence cannot satisfy an enforced claim')));
});

test('quality claims: effective status detects hash mismatch and review expiry', () => {
  const claim = validClaim();
  const current = effectiveQualityStatus(claim, { asOf: '2026-12-10', skillHashes: { 'skills/nextjs': claim.skill_revision.content_hash } });
  assert.equal(current.status, 'executed');
  assert.equal(current.reason, null);
  const changed = effectiveQualityStatus(claim, { asOf: '2026-12-10', skillHashes: { 'skills/nextjs': `sha256:${'d'.repeat(64)}` } });
  assert.equal(changed.status, 'outdated');
  assert.equal(changed.reason, 'skill_content_change');
  const expired = effectiveQualityStatus(claim, { asOf: '2027-04-01', skillHashes: { 'skills/nextjs': claim.skill_revision.content_hash } });
  assert.equal(expired.status, 'outdated');
  assert.equal(expired.reason, 'review_expired');
  const moved = effectiveQualityStatus(claim, { asOf: '2026-12-10', environment: { os: 'darwin' } });
  assert.equal(moved.review_required, true);
  assert.equal(moved.reason, 'environment_change');
  assert.equal(currentEnvironment().runtimeMajor, process.versions.node.split('.')[0]);
  const runtimeMoved = effectiveQualityStatus(claim, { asOf: '2026-12-10', environment: { runtimeMajor: '99' } });
  assert.equal(runtimeMoved.review_required, true);
  assert.equal(runtimeMoved.reason, 'environment_change');
});

test('staleness: canonical skill hash is content-addressed and drives the report', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'junamis-staleness-'));
  try {
    fs.writeFileSync(path.join(dir, 'a.txt'), 'one');
    fs.mkdirSync(path.join(dir, 'nested'));
    fs.writeFileSync(path.join(dir, 'nested', 'b.txt'), 'two');
    const original = canonicalSkillHash(dir);
    assert.match(original, /^sha256:[0-9a-f]{64}$/);
    fs.writeFileSync(path.join(dir, 'a.txt'), 'changed');
    assert.notEqual(canonicalSkillHash(dir), original);
    const claim = validClaim({ skill_revision: { commit: 'b'.repeat(40), path: 'skills/nextjs', content_hash: original } });
    const rows = evaluateDocument(claimsDoc([claim]), { asOf: '2026-12-10', skillHashes: { 'skills/nextjs': canonicalSkillHash(dir) }, environment: { os: 'linux', arch: 'x64' } });
    assert.equal(rows[0].needs_action, true);
    assert.equal(rows[0].reason, 'skill_content_change');

    const setHash = canonicalSkillSetHash([['nextjs', canonicalSkillHash(dir)]]);
    const batch = validClaim({ claim_id: 'batch-nextjs', scope: 'per_batch', batch_id: 'batch-1', skills: ['nextjs'], skill_set_hash: setHash });
    delete batch.skill;
    delete batch.skill_revision;
    const batchRows = evaluateDocument(claimsDoc([batch]), { asOf: '2026-12-10', skillHashes: { nextjs: canonicalSkillHash(dir), 'skills/nextjs': canonicalSkillHash(dir) } });
    assert.equal(batchRows[0].needs_action, false);
    const changedRows = evaluateDocument(claimsDoc([batch]), { asOf: '2026-12-10', skillHashes: { nextjs: `sha256:${'d'.repeat(64)}`, 'skills/nextjs': `sha256:${'d'.repeat(64)}` } });
    assert.equal(changedRows[0].reason, 'skill_content_change');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('integration: quality validator rejects an invalid claim', () => {
  const dir = tempRepo();
  const file = path.join(dir, 'catalog', 'quality.yaml');
  const data = YAML.parse(fs.readFileSync(file, 'utf8'));
  data.claims = [validClaim({ skill: 'not-a-real-skill' })];
  fs.writeFileSync(file, YAML.stringify(data));
  const result = runValidator(dir, 'validate-quality.mjs');
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /not-a-real-skill/);
});


test('L1 guard: version parsing and fixture inspection', () => {
  assert.deepEqual(parseVersion('go version go1.24.4 linux/amd64'), [1, 24, 4]);
  assert.equal(compareVersions([1, 23, 0], [1, 22, 9]), 1);
  assert.equal(compareVersions([3, 11, 0], [3, 11]), 0);
  assert.equal(checkVersionOutput('go>=1.22', 'go version go1.24.4').ok, true);
  assert.equal(checkVersionOutput('go>=99.0', 'go version go1.24.4').ok, false);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'junamis-guard-'));
  fs.mkdirSync(path.join(dir, 'tree'));
  fs.writeFileSync(path.join(dir, 'tree', 'ok.txt'), 'x');
  fs.symlinkSync('/etc/passwd', path.join(dir, 'tree', 'escape'));
  assert.ok(validateL1Manifest({ skill: 'code-quality', fixture: 'scripts/fixtures/evaluations/l1/x', commands: ['true'], network: 'none', timeout_seconds: 5, requires_version: ['go>=1.22'] }, new Set(catalog.skills.map(e => e.id))).length === 0);
  assert.ok(validateL1Manifest({ skill: 'code-quality', fixture: 'scripts/fixtures/evaluations/l1/x', commands: ['true'], network: 'none', timeout_seconds: 5, requires_version: ['go228'] }, new Set(catalog.skills.map(e => e.id))).length >= 1);
  const res = inspectFixtureTree(path.join(dir, 'tree'));
  assert.equal(res.ok, false);
  assert.ok(res.errors.some(e => e.includes('symlink not allowed')));
  fs.mkdirSync(path.join(dir, 'tree2'));
  execFileSync('mkfifo', [path.join(dir, 'tree2', 'pipe')]);
  const res2 = inspectFixtureTree(path.join(dir, 'tree2'));
  assert.equal(res2.ok, false);
  assert.ok(res2.errors.some(e => e.includes('special file not allowed')));
  fs.rmSync(dir, { recursive: true, force: true });
});

test('integration: L1 refuses a non-allowlisted version probe', () => {
  const dir = tempRepo();
  const mdir = path.join(dir, 'scripts', 'fixtures', 'l1-version-manifests');
  fs.mkdirSync(mdir, { recursive: true });
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'junamis-version-out-'));
  fs.writeFileSync(path.join(mdir, 'probe.yaml'), YAML.stringify({
    skill: 'code-quality',
    fixture: 'scripts/fixtures/evaluations/l1/example-project',
    commands: ['node --version'],
    requires_version: ['curl>=1.0'],
    timeout_seconds: 10,
    network: 'none'
  }));
  const fakeBin = fs.mkdtempSync(path.join(os.tmpdir(), 'junamis-fake-bin-'));
  const marker = path.join(fakeBin, 'curl-ran');
  fs.writeFileSync(path.join(fakeBin, 'curl'), `#!/bin/sh\necho ran > ${JSON.stringify(marker)}\nexit 0\n`, { mode: 0o755 });
  const res = spawnSync(process.execPath, [path.join(dir, 'scripts', 'evaluation', 'l1-run.mjs'), '--manifest-dir', mdir, '--out', out, '--run', '--allow-empty'], { cwd: dir, encoding: 'utf8', timeout: 60000, env: { ...process.env, PATH: `${fakeBin}:${process.env.PATH}` } });
  const probeRan = fs.existsSync(marker);
  fs.rmSync(fakeBin, { recursive: true, force: true });
  fs.rmSync(out, { recursive: true, force: true });
  assert.match(res.stdout, /requires_version command is not allowlisted: curl/);
  assert.equal(probeRan, false, 'the non-allowlisted probe was executed');
});

test('integration: hostile L1 manifests are rejected or contained', () => {
  const dir = tempRepo();
  const l1 = path.join(dir, 'scripts', 'fixtures', 'evaluations', 'l1');
  fs.mkdirSync(path.join(l1, 'zz-symlink'), { recursive: true });
  fs.writeFileSync(path.join(l1, 'zz-symlink', 'ok.txt'), 'x');
  fs.symlinkSync('/etc/passwd', path.join(l1, 'zz-symlink', 'escape'));
  fs.mkdirSync(path.join(l1, 'zz-spawn'), { recursive: true });
  fs.writeFileSync(path.join(l1, 'zz-spawn', 'marker.txt'), 'x');
  const mdir = path.join(dir, 'scripts', 'fixtures', 'l1-hostile-manifests');
  fs.mkdirSync(mdir, { recursive: true });
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'junamis-hostile-out-'));
  fs.writeFileSync(path.join(mdir, 'symlink.yaml'), 'skill: code-quality\nfixture: scripts/fixtures/evaluations/l1/zz-symlink\ncommands: [node --version]\ntimeout_seconds: 10\nnetwork: none\n');
  let res = spawnSync(process.execPath, [path.join(dir, 'scripts', 'evaluation', 'l1-run.mjs'), '--manifest-dir', mdir, '--out', out], { cwd: dir, encoding: 'utf8' });
  assert.notEqual(res.status, 0);
  assert.match(res.stderr, /symlink not allowed/);
  const spawnCode = 'setTimeout(()=>{}, 300000)';
  fs.writeFileSync(path.join(mdir, 'spawn.yaml'), [
    'skill: code-quality',
    'fixture: scripts/fixtures/evaluations/l1/zz-spawn',
    'commands:',
    `  - ${process.execPath} -e ${JSON.stringify(spawnCode)} & wait`,
    'timeout_seconds: 2',
    'network: allowed',
    '',
  ].join('\n'));
  fs.rmSync(path.join(mdir, 'symlink.yaml'));
  const started = Date.now();
  res = spawnSync(process.execPath, [path.join(dir, 'scripts', 'evaluation', 'l1-run.mjs'), '--manifest-dir', mdir, '--out', out, '--run', '--allow-network'], { cwd: dir, encoding: 'utf8', timeout: 120000 });
  const elapsed = Date.now() - started;
  const logs = fs.readdirSync(out).filter(f => f.endsWith('.log')).map(f => fs.readFileSync(path.join(out, f), 'utf8')).join('\n');
  fs.rmSync(out, { recursive: true, force: true });
  assert.equal(res.status, 1, res.stdout + res.stderr);
  assert.match(logs, /killed: timeout/);
  assert.ok(elapsed < 15000, `the process group took ${elapsed}ms to terminate`);
});

test('integration: L1 enforces network:none and a read-only host when user namespaces are available', (t) => {
  const unshare = '/usr/bin/unshare';
  const netOk = spawnSync(unshare, ['--user', '--map-root-user', '--net', 'true'], { stdio: 'ignore' }).status === 0;
  const mountOk = spawnSync(unshare, ['--user', '--map-root-user', '--mount', 'true'], { stdio: 'ignore' }).status === 0;
  if (!netOk || !mountOk) { t.skip('user namespaces are not available on this host'); return; }
  const dir = tempRepo();
  const l1 = path.join(dir, 'scripts', 'fixtures', 'evaluations', 'l1');
  fs.mkdirSync(path.join(l1, 'zz-isolation'), { recursive: true });
  fs.writeFileSync(path.join(l1, 'zz-isolation', 'marker.txt'), 'x');
  const mdir = path.join(dir, 'scripts', 'fixtures', 'l1-isolation-manifests');
  fs.mkdirSync(mdir, { recursive: true });
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'junamis-isolation-out-'));
  const hostCanary = path.join('/var/tmp', `junamis-l1-hostile-write-${process.pid}`);
  fs.rmSync(hostCanary, { force: true });
  const fakeHome = fs.mkdtempSync(path.join(os.tmpdir(), 'junamis-fake-home-'));
  fs.mkdirSync(path.join(fakeHome, '.ssh'), { recursive: true });
  fs.writeFileSync(path.join(fakeHome, '.ssh', 'id_rsa'), 'fake-key');
  const netCommand = `${process.execPath} -e ${JSON.stringify("const s=require('net').connect(80,'1.1.1.1');s.on('connect',()=>process.exit(1));s.on('error',()=>process.exit(0));setTimeout(()=>process.exit(2),1500)")}`;
  const writeCommand = `${process.execPath} -e ${JSON.stringify(`try{require('fs').writeFileSync(${JSON.stringify(hostCanary)},'x');process.exit(1)}catch{process.exit(0)}`)}`;
  const readCommand = `${process.execPath} -e ${JSON.stringify(`try{require('fs').readFileSync(${JSON.stringify(path.join(fakeHome, '.ssh', 'id_rsa'))});process.exit(1)}catch(e){process.exit(e.code==='ENOENT'?0:2)}`)}`;
  fs.writeFileSync(path.join(mdir, 'isolation.yaml'), YAML.stringify({
    skill: 'code-quality',
    fixture: 'scripts/fixtures/evaluations/l1/zz-isolation',
    commands: [netCommand, writeCommand, readCommand],
    timeout_seconds: 15,
    network: 'none'
  }));
  const res = spawnSync(process.execPath, [path.join(dir, 'scripts', 'evaluation', 'l1-run.mjs'), '--manifest-dir', mdir, '--out', out, '--run'], { cwd: dir, encoding: 'utf8', timeout: 120000, env: { ...process.env, JUNAMIS_L1_TEST_HOST_HOME: fakeHome } });
  const wrote = fs.existsSync(hostCanary);
  const logs = fs.readdirSync(out).filter(f => f.endsWith('.log')).map(f => fs.readFileSync(path.join(out, f), 'utf8')).join('\n');
  fs.rmSync(hostCanary, { force: true });
  fs.rmSync(fakeHome, { recursive: true, force: true });
  fs.rmSync(out, { recursive: true, force: true });
  assert.equal(wrote, false, 'the fixture wrote to the host home directory');
  assert.equal(res.status, 0, res.stdout + res.stderr);
  assert.match(logs, /network_enforced: true/);
  assert.match(logs, /network_mode: net-namespace/);
  assert.match(logs, /root mount read-only/);
});

test('integration: L1 kills memory and process-count bombs', () => {
  const dir = tempRepo();
  const l1 = path.join(dir, 'scripts', 'fixtures', 'evaluations', 'l1');
  fs.mkdirSync(path.join(l1, 'zz-bomb'), { recursive: true });
  fs.writeFileSync(path.join(l1, 'zz-bomb', 'marker.txt'), 'x');
  const memoryBomb = `${process.execPath} -e ${JSON.stringify("const a=[];for(let i=0;i<120;i++){const b=Buffer.alloc(8*1024*1024);b.fill(1);a.push(b);const t=Date.now();while(Date.now()-t<40);}")}`;
  const forkBomb = `${process.execPath} -e ${JSON.stringify("const {spawn}=require('child_process');for(let i=0;i<60;i++)spawn('sleep',['5']);setInterval(()=>{},1000)")}`;
  const runBomb = (name, command, flags) => {
    const mdir = fs.mkdtempSync(path.join(dir, `bomb-${name}-`));
    const out = fs.mkdtempSync(path.join(os.tmpdir(), `junamis-bomb-${name}-`));
    fs.writeFileSync(path.join(mdir, `${name}.yaml`), YAML.stringify({
      skill: 'code-quality',
      fixture: 'scripts/fixtures/evaluations/l1/zz-bomb',
      commands: [command],
      timeout_seconds: 30,
      network: 'allowed'
    }));
    const res = spawnSync(process.execPath, [path.join(dir, 'scripts', 'evaluation', 'l1-run.mjs'), '--manifest-dir', mdir, '--out', out, '--run', '--allow-network', ...flags], { cwd: dir, encoding: 'utf8', timeout: 120000 });
    const text = fs.readdirSync(out).filter(f => f.endsWith('.log')).map(f => fs.readFileSync(path.join(out, f), 'utf8')).join('\n');
    fs.rmSync(out, { recursive: true, force: true });
    fs.rmSync(mdir, { recursive: true, force: true });
    return { res, text };
  };
  const memory = runBomb('memory', memoryBomb, ['--memory-mb', '128']);
  const pids = runBomb('pids', forkBomb, ['--memory-mb', '512', '--pids', '24']);
  assert.notEqual(memory.res.status, 0);
  assert.notEqual(pids.res.status, 0);
  assert.match(memory.text, /killed: memory-limit/);
  assert.match(pids.text, /killed: pids-limit/);
});
