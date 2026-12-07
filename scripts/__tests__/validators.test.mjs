import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import YAML from 'yaml';
import { findDuplicateIds, containsRuntimeCoupling, isGenericPlan, hasRequiredSections, SLUG } from '../lib/rules.mjs';

const root = new URL('../../', import.meta.url).pathname;
const read = (p) => fs.readFileSync(root + p, 'utf8');
const catalog = YAML.parse(read('catalog/skills.yaml'));
const aliases = YAML.parse(read('catalog/aliases.yaml'));
const external = YAML.parse(read('catalog/external-skills.yaml'));

test('catalog has 602 unique IDs, 122 families and 480 capabilities', () => {
  assert.equal(catalog.skills.length, 602);
  assert.deepEqual(findDuplicateIds(catalog.skills), []);
  assert.equal(catalog.skills.filter(e => e.kind !== 'capability').length, 122);
  assert.equal(catalog.skills.filter(e => e.kind === 'capability').length, 480);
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
