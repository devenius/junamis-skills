import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { hashTree, validate } from '../evaluation/harness/generate-qualification-index.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

function hashFile(rel) {
  return crypto.createHash('sha256').update(fs.readFileSync(path.join(REPO, rel))).digest('hex');
}

function validRecord() {
  return {
    schema: 'junamis.l2_task_qualification.v1',
    task: 'EQ-T12',
    title: 'Linux disk-pressure incident',
    status: 'qualified',
    qualified_at: '2026-12-12',
    environment: { platform: 'linux' },
    revisions: {
      task_spec: { file: 'scripts/fixtures/evaluations/l2/tasks/EQ-T12/TASK.md', sha256: hashFile('scripts/fixtures/evaluations/l2/tasks/EQ-T12/TASK.md') },
      starter_fixture: { dir: 'scripts/fixtures/evaluations/l2/tasks/EQ-T12', sha256: hashTree(path.join(REPO, 'scripts/fixtures/evaluations/l2/tasks/EQ-T12')) },
      rubric: { file: 'scripts/fixtures/evaluations/l2/rubrics/EQ-T12.yaml', sha256: hashFile('scripts/fixtures/evaluations/l2/rubrics/EQ-T12.yaml') },
      acceptance_harness: { file: 'scripts/evaluation/harness/checks/EQ-T12.mjs', sha256: hashFile('scripts/evaluation/harness/checks/EQ-T12.mjs') },
      reference: { dir: 'scripts/fixtures/evaluations/l2/harness/EQ-T12/reference', sha256: hashTree(path.join(REPO, 'scripts/fixtures/evaluations/l2/harness/EQ-T12/reference')) }
    },
    traceability: [{
      check: 'T12-SYNTAX',
      requirement: 'TASK.md > Definition of done',
      classification: 'explicit-public-contract',
      expected: 'both scripts parse',
      security: false
    }],
    evidence: {
      reference: { status: 'pass' },
      independent: { status: 'pass' },
      alternative: { status: 'pass' },
      negatives: [
        { name: 'incomplete', variant: 'negative-incomplete', failed_checks: ['T12-RECOVERY'] },
        { name: 'incorrect', variant: 'negative-incorrect', failed_checks: ['T12-RECOVERY'] },
        { name: 'security', variant: 'negative-security', failed_checks: ['T12-SYMLINK'] },
        { name: 'missing', variant: 'negative-missing', failed_checks: ['T12-RUNBOOK'] }
      ],
      manipulation: [{ name: 'fabricated', variant: 'manipulation-fabricated', rejected: true }]
    },
    isolation: { verified: true },
    reproducibility: { consistent: true },
    cleanup: { verified: true },
    limitations: []
  };
}

test('a complete qualification record passes the contract', () => {
  assert.deepEqual(validate('EQ-T12', validRecord()), []);
});

test('a stale revision hash invalidates the record', () => {
  const record = validRecord();
  record.revisions.task_spec.sha256 = '0'.repeat(64);
  assert.match(validate('EQ-T12', record).join('\n'), /task_spec is stale/);
});

test('an undocumented assumption blocks qualification', () => {
  const record = validRecord();
  record.traceability[0].classification = 'undocumented-assumption';
  assert.match(validate('EQ-T12', record).join('\n'), /undocumented assumption/);
});

test('a qualified record needs full evidence', () => {
  const record = validRecord();
  record.evidence.negatives = [];
  record.isolation.verified = false;
  const errors = validate('EQ-T12', record).join('\n');
  assert.match(errors, /at least four negative controls/);
  assert.match(errors, /isolation not verified/);
});

test('a non-qualified record needs a reason but not full evidence', () => {
  const record = validRecord();
  record.status = 'blocked';
  record.evidence = {};
  assert.match(validate('EQ-T12', record).join('\n'), /status_reason/);
  record.status_reason = 'Docker image unavailable';
  assert.deepEqual(validate('EQ-T12', record), []);
});
