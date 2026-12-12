// Deterministic blinding for L2 judge packets: neutral packet IDs, a private
// answer key and a leak report. It never calls a model and holds no provider
// configuration.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';

export const BLIND_SCHEMA = 'junamis.l2_blind.v1';

const MAX_EXCERPT = 120;
const PACKET_ID = /^ans-[0-9a-f]{8}$/;
const LEAK_KINDS = ['condition', 'model', 'skill', 'custom'];

// Seeded PRNG (xmur3 string hash feeding mulberry32), kept local so blinding
// stays deterministic even if sibling helpers change.
function xmur3(value) {
  let h = 1779033703 ^ value.length;
  for (let i = 0; i < value.length; i++) {
    h = Math.imul(h ^ value.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return h >>> 0;
  };
}

function mulberry32(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle(items, seed) {
  const out = [...items];
  const rng = mulberry32(xmur3(String(seed))());
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function requireString(value, label) {
  if (typeof value !== 'string' || value.trim() === '') throw new Error(`${label} must be a non-empty string`);
  return value;
}

function optionalString(value, label) {
  if (value === undefined || value === null) return null;
  return requireString(value, label);
}

function normalizeAnswers(answers) {
  if (!Array.isArray(answers)) throw new Error('answers must be an array');
  const seen = new Set();
  return answers.map((answer, index) => {
    if (answer === null || typeof answer !== 'object' || Array.isArray(answer)) throw new Error(`answers[${index}] must be an object`);
    const answer_id = requireString(answer.answer_id, `answers[${index}].answer_id`);
    if (seen.has(answer_id)) throw new Error(`duplicate answer_id: ${answer_id}`);
    seen.add(answer_id);
    const repetition = answer.repetition ?? null;
    if (repetition !== null && typeof repetition !== 'number' && typeof repetition !== 'string') {
      throw new Error(`answers[${index}].repetition must be a number, string or null`);
    }
    return {
      answer_id,
      task: requireString(answer.task, `answers[${index}].task`),
      condition: optionalString(answer.condition, `answers[${index}].condition`),
      model: optionalString(answer.model, `answers[${index}].model`),
      repetition,
      text: requireString(answer.text, `answers[${index}].text`)
    };
  });
}

// A sensitive term is either a plain string (reported as a custom term) or
// { term, kind } where kind is "skill" or "custom".
function normalizeSensitiveTerms(terms) {
  if (terms === undefined || terms === null) return [];
  if (!Array.isArray(terms)) throw new Error('sensitiveTerms must be an array');
  return terms.map((entry, index) => {
    if (typeof entry === 'string') return { term: requireString(entry, `sensitiveTerms[${index}]`), kind: 'custom' };
    if (entry === null || typeof entry !== 'object' || Array.isArray(entry)) throw new Error(`sensitiveTerms[${index}] must be a string or { term, kind }`);
    const term = requireString(entry.term, `sensitiveTerms[${index}].term`);
    const kind = entry.kind ?? 'custom';
    if (kind !== 'skill' && kind !== 'custom') throw new Error(`sensitiveTerms[${index}].kind must be "skill" or "custom"`);
    return { term, kind };
  });
}

function leakTerms(answers, sensitiveTerms) {
  const byKey = new Map();
  const add = (term, kind) => {
    if (typeof term !== 'string' || term.trim() === '') return;
    const key = `${kind}\u0000${term.toLowerCase()}`;
    if (!byKey.has(key)) byKey.set(key, { term, kind });
  };
  for (const answer of answers) {
    add(answer.condition, 'condition');
    add(answer.model, 'model');
  }
  for (const entry of sensitiveTerms) add(entry.term, entry.kind);
  return [...byKey.values()];
}

// At most 120 characters around the match. When the text is longer, the
// window is trimmed from whichever edge is farther from the match.
function excerptAround(text, index, termLength) {
  if (text.length <= MAX_EXCERPT) return text;
  const context = Math.max(0, MAX_EXCERPT - termLength);
  let start = Math.max(0, index - Math.floor(context / 2));
  let end = Math.min(text.length, start + MAX_EXCERPT);
  start = Math.max(0, end - MAX_EXCERPT);
  let excerpt = text.slice(start, end);
  if (start > 0) excerpt = `...${excerpt.slice(3)}`;
  if (end < text.length) excerpt = `${excerpt.slice(0, MAX_EXCERPT - 3)}...`;
  return excerpt;
}

function findLeaks(packets, terms) {
  const leaks = [];
  for (const packet of packets) {
    const haystack = packet.text.toLowerCase();
    for (const { term, kind } of terms) {
      const needle = term.toLowerCase();
      const index = haystack.indexOf(needle);
      if (index === -1) continue;
      leaks.push({ packet_id: packet.packet_id, term, kind, excerpt: excerptAround(packet.text, index, needle.length) });
    }
  }
  return leaks;
}

function makePacketId(seed, answerId, used) {
  for (let attempt = 0; ; attempt++) {
    const digest = crypto.createHash('sha256').update(`${seed}\u0000${answerId}\u0000${attempt}`).digest('hex');
    const id = `ans-${digest.slice(0, 8)}`;
    if (!used.has(id)) {
      used.add(id);
      return id;
    }
  }
}

/**
 * Build judge-visible packets from answer texts, plus the private key and the
 * leak report. Packet order is a deterministic shuffle of the input for a
 * given seed; packet IDs are derived from the seed and answer ID, so they stay
 * stable across input orderings.
 */
export function createBlindPackets(answers, { seed, sensitiveTerms = [] } = {}) {
  if (seed === undefined || seed === null) throw new Error('seed is required');
  if (typeof seed === 'string' ? seed === '' : !Number.isFinite(seed)) throw new Error('seed must be a finite number or a non-empty string');
  const normalized = normalizeAnswers(answers);
  const terms = leakTerms(normalized, normalizeSensitiveTerms(sensitiveTerms));
  const ordered = shuffle(normalized, seed);
  const used = new Set();
  const packets = [];
  const key = [];
  for (const answer of ordered) {
    const packet_id = makePacketId(seed, answer.answer_id, used);
    packets.push({ packet_id, task: answer.task, text: answer.text });
    key.push({ packet_id, answer_id: answer.answer_id, condition: answer.condition, model: answer.model, repetition: answer.repetition });
  }
  return { schema: BLIND_SCHEMA, seed, packets, key, leaks: findLeaks(packets, terms) };
}

/** Count leaks by kind and packet. Pass { packetCount } to add a per-packet rate. */
export function summarizeLeaks(leaks, options = {}) {
  if (!Array.isArray(leaks)) throw new Error('leaks must be an array');
  const by_kind = Object.fromEntries(LEAK_KINDS.map((kind) => [kind, 0]));
  const packets = new Set();
  for (const leak of leaks) {
    if (leak === null || typeof leak !== 'object') throw new Error('leak entries must be objects');
    const kind = leak.kind ?? 'custom';
    by_kind[kind] = (by_kind[kind] ?? 0) + 1;
    if (typeof leak.packet_id === 'string' && leak.packet_id !== '') packets.add(leak.packet_id);
  }
  const summary = { total: leaks.length, by_kind, packets_with_leaks: packets.size };
  const { packetCount } = options;
  if (Number.isInteger(packetCount) && packetCount >= 0) {
    summary.leak_rate_per_packet = packetCount === 0 ? 0 : packets.size / packetCount;
  }
  return summary;
}

function validateKeyIntegrity(packets, key) {
  if (!Array.isArray(packets)) throw new Error('packets must be an array');
  if (!Array.isArray(key)) throw new Error('key must be an array');
  const packetIds = new Set();
  for (const packet of packets) {
    if (packet === null || typeof packet !== 'object') throw new Error('packet entries must be objects');
    requireString(packet.packet_id, 'packet.packet_id');
    if (!PACKET_ID.test(packet.packet_id)) throw new Error(`invalid packet_id: ${packet.packet_id}`);
    if (packetIds.has(packet.packet_id)) throw new Error(`duplicate packet_id: ${packet.packet_id}`);
    packetIds.add(packet.packet_id);
  }
  const keyed = new Set();
  for (const entry of key) {
    if (entry === null || typeof entry !== 'object') throw new Error('key entries must be objects');
    requireString(entry.packet_id, 'key.packet_id');
    if (keyed.has(entry.packet_id)) throw new Error(`duplicate key entry for packet_id: ${entry.packet_id}`);
    if (!packetIds.has(entry.packet_id)) throw new Error(`key references unknown packet_id: ${entry.packet_id}`);
    keyed.add(entry.packet_id);
  }
  for (const id of packetIds) {
    if (!keyed.has(id)) throw new Error(`missing key entry for packet_id: ${id}`);
  }
}

function writeAtomic(file, content, mode) {
  const tmp = path.join(path.dirname(file), `.${path.basename(file)}.${process.pid}.${crypto.randomBytes(6).toString('hex')}.tmp`);
  try {
    fs.writeFileSync(tmp, content, { mode: mode ?? 0o666 });
    if (mode !== undefined) fs.chmodSync(tmp, mode);
    fs.renameSync(tmp, file);
  } catch (error) {
    try { fs.unlinkSync(tmp); } catch { /* already renamed or never written */ }
    throw error;
  }
}

/**
 * Write the public packet set and the private key. packets.yaml never contains
 * labels; key.yaml is written atomically with mode 0600.
 */
export function writeBlindSet(dir, result) {
  requireString(dir, 'dir');
  if (result === null || typeof result !== 'object') throw new Error('result must be an object');
  validateKeyIntegrity(result.packets, result.key);
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  const packetsPath = path.join(dir, 'packets.yaml');
  const keyPath = path.join(dir, 'key.yaml');
  const publicDoc = { schema: result.schema, seed: result.seed, packets: result.packets };
  const privateDoc = { schema: result.schema, seed: result.seed, key: result.key };
  if (Array.isArray(result.leaks)) privateDoc.leaks = result.leaks;
  writeAtomic(packetsPath, YAML.stringify(publicDoc, { lineWidth: 0 }));
  writeAtomic(keyPath, YAML.stringify(privateDoc, { lineWidth: 0 }), 0o600);
  return { packets: packetsPath, key: keyPath };
}

/** Read a written blind set and check that every packet has exactly one key entry. */
export function loadBlindSet(dir) {
  requireString(dir, 'dir');
  const packetsPath = path.join(dir, 'packets.yaml');
  const keyPath = path.join(dir, 'key.yaml');
  const packetsDoc = YAML.parse(fs.readFileSync(packetsPath, 'utf8'));
  const keyDoc = YAML.parse(fs.readFileSync(keyPath, 'utf8'));
  if (packetsDoc === null || typeof packetsDoc !== 'object') throw new Error(`${packetsPath}: expected a YAML mapping`);
  if (keyDoc === null || typeof keyDoc !== 'object') throw new Error(`${keyPath}: expected a YAML mapping`);
  validateKeyIntegrity(packetsDoc.packets, keyDoc.key);
  if (packetsDoc.schema !== keyDoc.schema) throw new Error('packets.yaml and key.yaml disagree on schema');
  if (packetsDoc.seed !== keyDoc.seed) throw new Error('packets.yaml and key.yaml disagree on seed');
  const result = { schema: packetsDoc.schema, seed: packetsDoc.seed, packets: packetsDoc.packets, key: keyDoc.key };
  if (Array.isArray(keyDoc.leaks)) result.leaks = keyDoc.leaks;
  return result;
}
