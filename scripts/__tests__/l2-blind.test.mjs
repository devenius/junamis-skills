import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import YAML from 'yaml';
import { createBlindPackets, summarizeLeaks, writeBlindSet, loadBlindSet } from '../evaluation/l2/lib/blind.mjs';

const SALT = 'ab'.repeat(32);

const ANSWERS = [
  { answer_id: 'answer-secret-gamma-1', task: 'EQ-T01', condition: 'condition-secret-alpha', model: 'model-secret-beta', repetition: 'rep-secret-7', text: 'First answer text.' },
  { answer_id: 'answer-secret-gamma-2', task: 'EQ-T01', condition: 'condition-other', model: 'model-other', repetition: 'rep-secret-8', text: 'Second answer text.' },
  { answer_id: 'answer-secret-gamma-3', task: 'EQ-T02', condition: 'condition-third', model: 'model-third', repetition: 'rep-secret-9', text: 'Third answer text.' },
  { answer_id: 'answer-secret-gamma-4', task: 'EQ-T02', condition: 'condition-fourth', model: 'model-fourth', repetition: 'rep-secret-10', text: 'Fourth answer text.' }
];

test('packets strip answer metadata and expose only neutral fields', () => {
  const result = createBlindPackets(ANSWERS, { seed: 42, salt: SALT });
  assert.equal(result.packets.length, ANSWERS.length);
  for (const packet of result.packets) {
    assert.deepEqual(Object.keys(packet).sort(), ['packet_id', 'task', 'text']);
    assert.match(packet.packet_id, /^ans-[0-9a-f]{8}$/);
  }
  const serialized = JSON.stringify(result.packets);
  for (const answer of ANSWERS) {
    assert.ok(!serialized.includes(answer.answer_id), answer.answer_id);
    assert.ok(!serialized.includes(answer.condition), answer.condition);
    assert.ok(!serialized.includes(answer.model), answer.model);
    assert.ok(!serialized.includes(answer.repetition), answer.repetition);
  }
  assert.ok(!serialized.includes('condition'));
  assert.ok(!serialized.includes('model'));
  assert.ok(!serialized.includes('repetition'));
  assert.ok(!serialized.includes(SALT));
  assert.ok(!JSON.stringify(result).includes(SALT));
});

test('packet IDs and order are deterministic for the same seed and salt', () => {
  const first = createBlindPackets(ANSWERS, { seed: 7, salt: SALT });
  const second = createBlindPackets(ANSWERS, { seed: 7, salt: SALT });
  assert.deepEqual(first.packets, second.packets);
  assert.deepEqual(first.key, second.key);
  assert.equal(new Set(first.packets.map((p) => p.packet_id)).size, ANSWERS.length);
});

test('a fresh random salt changes packet IDs but keeps the seeded order', () => {
  const first = createBlindPackets(ANSWERS, { seed: 7 });
  const second = createBlindPackets(ANSWERS, { seed: 7 });
  assert.deepEqual(first.packets.map((p) => p.text), second.packets.map((p) => p.text));
  assert.notDeepEqual(first.packets.map((p) => p.packet_id), second.packets.map((p) => p.packet_id));
});

test('seed and answer_id alone cannot reproduce a packet ID', () => {
  const result = createBlindPackets(ANSWERS, { seed: 7, salt: SALT });
  for (const entry of result.key) {
    const naive = `ans-${crypto.createHash('sha256').update(`${7}\u0000${entry.answer_id}\u0000`).digest('hex').slice(0, 8)}`;
    assert.notEqual(entry.packet_id, naive, entry.answer_id);
    const salted = `ans-${crypto.createHmac('sha256', SALT).update(entry.answer_id).digest('hex').slice(0, 8)}`;
    assert.equal(entry.packet_id, salted);
  }
});

test('a different seed changes the packet order', () => {
  const first = createBlindPackets(ANSWERS, { seed: 7, salt: SALT });
  const second = createBlindPackets(ANSWERS, { seed: 9, salt: SALT });
  assert.notDeepEqual(first.packets.map((p) => p.packet_id), second.packets.map((p) => p.packet_id));
});

test('every packet has exactly one key entry with the private metadata', () => {
  const result = createBlindPackets(ANSWERS, { seed: 11, salt: SALT });
  const packetIds = new Set(result.packets.map((p) => p.packet_id));
  const keyIds = new Set(result.key.map((k) => k.packet_id));
  assert.equal(result.key.length, result.packets.length);
  assert.equal(keyIds.size, result.key.length);
  assert.deepEqual(keyIds, packetIds);
  assert.deepEqual(new Set(result.key.map((k) => k.answer_id)), new Set(ANSWERS.map((a) => a.answer_id)));
  for (const entry of result.key) {
    assert.deepEqual(Object.keys(entry).sort(), ['answer_id', 'condition', 'model', 'packet_id', 'repetition']);
  }
});

test('leak report finds condition, model, skill and custom terms case-insensitively', () => {
  const answers = [
    { answer_id: 'leak-1', task: 'EQ-T01', condition: 'Condition-One', model: 'Model-Alpha-1', repetition: 1, text: 'The baseline mentions condition-one explicitly.' },
    { answer_id: 'leak-2', task: 'EQ-T01', condition: 'Condition-Two', model: 'Model-Beta-2', repetition: 2, text: 'A second answer cites MODEL-ALPHA-1, skill-special-id and custom-secret-token.' }
  ];
  const result = createBlindPackets(answers, {
    seed: 3,
    salt: SALT,
    sensitiveTerms: [{ term: 'skill-special-id', kind: 'skill' }, 'custom-secret-token']
  });
  const byTerm = new Map(result.leaks.map((leak) => [leak.term.toLowerCase(), leak]));
  assert.equal(byTerm.get('condition-one').kind, 'condition');
  assert.equal(byTerm.get('model-alpha-1').kind, 'model');
  assert.equal(byTerm.get('skill-special-id').kind, 'skill');
  assert.equal(byTerm.get('custom-secret-token').kind, 'custom');
  assert.equal(byTerm.has('condition-two'), false);
  assert.equal(byTerm.has('model-beta-2'), false);
  for (const leak of result.leaks) {
    assert.ok(leak.packet_id.startsWith('ans-'));
    assert.ok(leak.excerpt.toLowerCase().includes(leak.term.toLowerCase()), leak.term);
    assert.ok(leak.excerpt.length <= 120);
  }
});

test('leak matching normalizes separators: no-skills vs no skills and gpt-4o vs GPT 4o', () => {
  const answers = [
    { answer_id: 'norm-1', task: 'T', condition: 'no-skills', model: 'gpt-4o', repetition: 1, text: 'This run had NO SKILLS and used GPT 4o.' }
  ];
  const result = createBlindPackets(answers, { seed: 2, salt: SALT });
  const terms = result.leaks.map((leak) => `${leak.kind}:${leak.term.toLowerCase()}`);
  assert.ok(terms.includes('condition:no-skills'), terms.join(','));
  assert.ok(terms.includes('model:gpt-4o'), terms.join(','));

  const reversed = createBlindPackets(
    [{ answer_id: 'norm-2', task: 'T', condition: 'plain', model: 'plain-model', repetition: 1, text: 'It uses no-skills and gpt 4o.' }],
    { seed: 2, salt: SALT, sensitiveTerms: ['no skills', 'GPT-4o'] }
  );
  const reversedTerms = reversed.leaks.map((leak) => leak.term.toLowerCase());
  assert.ok(reversedTerms.includes('no skills'), reversedTerms.join(','));
  assert.ok(reversedTerms.includes('gpt-4o'), reversedTerms.join(','));
});

test('leak matching finds an embedded answer_id', () => {
  const answers = [
    { answer_id: 'answer-abc-123', task: 'T', condition: 'long-condition', model: 'long-model', repetition: 1, text: 'Prefix ANSWER_ABC_123 suffix.' }
  ];
  const result = createBlindPackets(answers, { seed: 2, salt: SALT });
  const leak = result.leaks.find((entry) => entry.kind === 'answer_id');
  assert.ok(leak, JSON.stringify(result.leaks));
  assert.equal(leak.term, 'answer-abc-123');
  assert.ok(leak.excerpt.includes('ANSWER_ABC_123'));
});

test('one-character terms are skipped', () => {
  const result = createBlindPackets(
    [{ answer_id: 'one-1', task: 'T', condition: 'long-condition', model: 'long-model', repetition: 1, text: 'x marks the spot.' }],
    { seed: 2, salt: SALT, sensitiveTerms: ['x'] }
  );
  assert.deepEqual(result.leaks, []);
});

test('generic words such as "model" are not leaks', () => {
  const result = createBlindPackets(
    [{ answer_id: 'generic-1', task: 'T', condition: 'baseline', model: 'gpt-4o-mini', repetition: 1, text: 'The model answered generically.' }],
    { seed: 5, salt: SALT }
  );
  assert.deepEqual(result.leaks, []);
});

test('long answer text produces an excerpt of at most 120 characters', () => {
  const text = `${'x'.repeat(300)} needle-term ${'y'.repeat(300)}`;
  const result = createBlindPackets(
    [{ answer_id: 'long-1', task: 'T', condition: 'condition-long', model: 'model-long', repetition: 1, text }],
    { seed: 1, salt: SALT, sensitiveTerms: ['needle-term'] }
  );
  assert.equal(result.leaks.length, 1);
  const [leak] = result.leaks;
  assert.ok(leak.excerpt.length <= 120, String(leak.excerpt.length));
  assert.ok(leak.excerpt.toLowerCase().includes('needle-term'));
  assert.ok(leak.excerpt.startsWith('...'));
  assert.ok(leak.excerpt.endsWith('...'));
});

test('summarizeLeaks counts known kinds and reports unknown kinds separately', () => {
  const summary = summarizeLeaks([
    { packet_id: 'ans-00000001', term: 'a', kind: 'condition', excerpt: '' },
    { packet_id: 'ans-00000001', term: 'b', kind: 'model', excerpt: '' },
    { packet_id: 'ans-00000002', term: 'c', kind: 'skill', excerpt: '' },
    { packet_id: 'ans-00000002', term: 'd', kind: 'provider', excerpt: '' }
  ]);
  assert.equal(summary.total, 4);
  assert.deepEqual(summary.by_kind, { condition: 1, model: 1, skill: 1, custom: 0, answer_id: 0 });
  assert.deepEqual(summary.ignored, { total: 1, by_kind: { provider: 1 } });
  assert.equal(summary.packets_with_leaks, 2);
});

test('writeBlindSet and loadBlindSet round-trip with a private key file', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'l2-blind-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const out = path.join(dir, 'blind');
  const result = createBlindPackets(ANSWERS, { seed: 13, salt: SALT });
  const paths = writeBlindSet(out, result);

  assert.ok(fs.existsSync(paths.packets));
  assert.ok(fs.existsSync(paths.key));
  assert.equal(fs.statSync(paths.key).mode & 0o777, 0o600);
  const packetsText = fs.readFileSync(paths.packets, 'utf8');
  const keyText = fs.readFileSync(paths.key, 'utf8');
  assert.ok(!packetsText.includes('answer_id'));
  assert.ok(!packetsText.includes(SALT));
  assert.ok(keyText.includes('answer_id'));
  assert.equal(YAML.parse(keyText).salt, SALT);

  const loaded = loadBlindSet(out);
  assert.deepEqual(loaded.packets, result.packets);
  assert.deepEqual(loaded.key, result.key);
  assert.deepEqual(loaded.leaks, result.leaks);
});

test('loadBlindSet rejects a key file that is not 0600', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'l2-blind-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const result = createBlindPackets(ANSWERS, { seed: 15, salt: SALT });
  const paths = writeBlindSet(dir, result);
  fs.chmodSync(paths.key, 0o644);
  assert.throws(() => loadBlindSet(dir), /0600/);
});

test('loadBlindSet rejects a key that does not cover every packet', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'l2-blind-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const result = createBlindPackets(ANSWERS, { seed: 17, salt: SALT });
  const paths = writeBlindSet(dir, result);
  const keyDoc = YAML.parse(fs.readFileSync(paths.key, 'utf8'));
  keyDoc.key.pop();
  fs.writeFileSync(paths.key, YAML.stringify(keyDoc));
  assert.throws(() => loadBlindSet(dir), /missing key entry/);
});

test('loadBlindSet rejects duplicate answer_ids in the key', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'l2-blind-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const result = createBlindPackets(ANSWERS, { seed: 19, salt: SALT });
  const paths = writeBlindSet(dir, result);
  const keyDoc = YAML.parse(fs.readFileSync(paths.key, 'utf8'));
  keyDoc.key[1].answer_id = keyDoc.key[0].answer_id;
  fs.writeFileSync(paths.key, YAML.stringify(keyDoc));
  assert.throws(() => loadBlindSet(dir), /duplicate answer_id/);
});

test('createBlindPackets rejects duplicate answer IDs and empty text', () => {
  const base = { task: 'T', condition: 'c', model: 'm', repetition: 1, text: 'ok' };
  assert.throws(
    () => createBlindPackets([{ ...base, answer_id: 'dup' }, { ...base, answer_id: 'dup' }], { seed: 1 }),
    /duplicate answer_id/
  );
  assert.throws(
    () => createBlindPackets([{ ...base, answer_id: 'empty', text: '   ' }], { seed: 1 }),
    /text must be a non-empty string/
  );
});
