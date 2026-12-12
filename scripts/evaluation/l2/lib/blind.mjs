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
const LEAK_KINDS = ['condition', 'model', 'skill', 'custom', 'answer_id'];

// Packet IDs are keyed with a private salt. It is kept off the result object so
// a caller cannot print it along with the packets; writeBlindSet reads it back
// from here and persists it only in key.yaml.
const blindSalts = new WeakMap();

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

function normalizeSalt(salt) {
  if (salt === undefined || salt === null) return crypto.randomBytes(32);
  if (Buffer.isBuffer(salt)) return salt;
  if (salt instanceof Uint8Array) return Buffer.from(salt);
  if (typeof salt === 'string' && salt.trim() !== '') return salt;
  throw new Error('salt must be a non-empty string, Buffer or Uint8Array');
}

function storeSalt(salt) {
  return Buffer.isBuffer(salt) ? salt.toString('hex') : salt;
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

// Any *_id field can identify the answerer, condition or run, so all of them
// are scanned for leaks, not just answer_id.
function labelIdTerms(answers) {
  const terms = [];
  for (const answer of answers) {
    if (answer === null || typeof answer !== 'object' || Array.isArray(answer)) continue;
    for (const [field, value] of Object.entries(answer)) {
      if (field.endsWith('_id') && typeof value === 'string' && value.trim() !== '') terms.push({ term: value, kind: 'answer_id' });
    }
  }
  return terms;
}

function leakTerms(answers, sensitiveTerms, idTerms = []) {
  const byKey = new Map();
  const add = (term, kind) => {
    if (typeof term !== 'string' || term.trim() === '') return;
    const key = `${kind}\u0000${term.toLowerCase()}`;
    if (!byKey.has(key)) byKey.set(key, { term, kind });
  };
  for (const answer of answers) {
    add(answer.condition, 'condition');
    add(answer.model, 'model');
    add(answer.answer_id, 'answer_id');
  }
  for (const entry of sensitiveTerms) add(entry.term, entry.kind);
  for (const entry of idTerms) add(entry.term, entry.kind);
  return [...byKey.values()];
}

// Lowercase, then collapse every non-alphanumeric run to one space. The
// positions array maps each normalized character back to the source index so
// the excerpt can still be cut from the original text.
function normalizeForMatch(value) {
  const lower = value.toLowerCase();
  let normalized = '';
  const positions = [];
  let separator = false;
  for (let i = 0; i < lower.length; i++) {
    const char = lower[i];
    if ((char >= 'a' && char <= 'z') || (char >= '0' && char <= '9')) {
      if (separator && normalized !== '') {
        normalized += ' ';
        positions.push(i);
      }
      separator = false;
      normalized += char;
      positions.push(i);
    } else {
      separator = true;
    }
  }
  return { normalized, positions };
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

// Leak scanning is a denylist: it only finds terms it is given and cannot
// prove the absence of an unknown label. Denylist-based metadata stripping
// elsewhere (for example randomizeAnswers in randomize.mjs, owned by another
// module) has the same limitation.
function findLeaks(packets, terms) {
  const leaks = [];
  const prepared = terms
    .map((entry) => ({ ...entry, needle: normalizeForMatch(entry.term).normalized }))
    .filter((entry) => entry.needle.length > 1);
  for (const packet of packets) {
    const { normalized, positions } = normalizeForMatch(packet.text);
    for (const { term, kind, needle } of prepared) {
      const index = normalized.indexOf(needle);
      if (index === -1) continue;
      const start = positions[index];
      const end = positions[index + needle.length - 1] + 1;
      leaks.push({ packet_id: packet.packet_id, term, kind, excerpt: excerptAround(packet.text, start, end - start) });
    }
  }
  return leaks;
}

// The first attempt is exactly HMAC-SHA256(salt, answer_id); the counter only
// resolves the (rare) 32-bit prefix collision without reusing a packet ID.
function makePacketId(salt, answerId, used) {
  for (let attempt = 0; ; attempt++) {
    const input = attempt === 0 ? answerId : `${answerId}\u0000${attempt}`;
    const digest = crypto.createHmac('sha256', salt).update(input).digest('hex');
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
 * given seed. Packet IDs are HMACs of the answer ID under a private salt:
 * a fresh 32-byte salt is generated per call, or options.salt is used for
 * reproducible tests.
 */
export function createBlindPackets(answers, options = {}) {
  const { seed, sensitiveTerms = [], salt: saltOption } = options ?? {};
  if (seed === undefined || seed === null) throw new Error('seed is required');
  if (typeof seed === 'string' ? seed === '' : !Number.isFinite(seed)) throw new Error('seed must be a finite number or a non-empty string');
  const salt = normalizeSalt(saltOption);
  const normalized = normalizeAnswers(answers);
  const terms = leakTerms(normalized, normalizeSensitiveTerms(sensitiveTerms), labelIdTerms(answers));
  const ordered = shuffle(normalized, seed);
  const used = new Set();
  const packets = [];
  const key = [];
  for (const answer of ordered) {
    const packet_id = makePacketId(salt, answer.answer_id, used);
    packets.push({ packet_id, task: answer.task, text: answer.text });
    key.push({ packet_id, answer_id: answer.answer_id, condition: answer.condition, model: answer.model, repetition: answer.repetition });
  }
  const result = { schema: BLIND_SCHEMA, seed, packets, key, leaks: findLeaks(packets, terms) };
  blindSalts.set(result, storeSalt(salt));
  return result;
}

/**
 * Count leaks by known kind and by packet. Unknown kinds are reported under
 * `ignored` instead of being folded into by_kind. Pass { packetCount } to add
 * a per-packet rate.
 */
export function summarizeLeaks(leaks, options = {}) {
  if (!Array.isArray(leaks)) throw new Error('leaks must be an array');
  const by_kind = Object.fromEntries(LEAK_KINDS.map((kind) => [kind, 0]));
  const unknownByKind = {};
  let unknownTotal = 0;
  const packets = new Set();
  for (const leak of leaks) {
    if (leak === null || typeof leak !== 'object') throw new Error('leak entries must be objects');
    const kind = leak.kind;
    if (LEAK_KINDS.includes(kind)) by_kind[kind] += 1;
    else {
      const label = typeof kind === 'string' && kind !== '' ? kind : 'unknown';
      unknownByKind[label] = (unknownByKind[label] ?? 0) + 1;
      unknownTotal += 1;
    }
    if (typeof leak.packet_id === 'string' && leak.packet_id !== '') packets.add(leak.packet_id);
  }
  const summary = { total: leaks.length, by_kind, packets_with_leaks: packets.size };
  if (unknownTotal > 0) summary.ignored = { total: unknownTotal, by_kind: unknownByKind };
  const { packetCount } = options ?? {};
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
  const answerIds = new Set();
  for (const entry of key) {
    if (entry === null || typeof entry !== 'object') throw new Error('key entries must be objects');
    requireString(entry.packet_id, 'key.packet_id');
    requireString(entry.answer_id, 'key.answer_id');
    if (keyed.has(entry.packet_id)) throw new Error(`duplicate key entry for packet_id: ${entry.packet_id}`);
    if (!packetIds.has(entry.packet_id)) throw new Error(`key references unknown packet_id: ${entry.packet_id}`);
    if (answerIds.has(entry.answer_id)) throw new Error(`duplicate answer_id in key: ${entry.answer_id}`);
    keyed.add(entry.packet_id);
    answerIds.add(entry.answer_id);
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
 * labels or the salt; key.yaml is written atomically with mode 0600.
 */
export function writeBlindSet(dir, result) {
  requireString(dir, 'dir');
  if (result === null || typeof result !== 'object') throw new Error('result must be an object');
  validateKeyIntegrity(result.packets, result.key);
  const salt = blindSalts.get(result) ?? result.salt;
  const storedSalt = Buffer.isBuffer(salt) ? salt.toString('hex') : salt;
  if (typeof storedSalt !== 'string' || storedSalt === '') throw new Error('result is missing the private salt; create it with createBlindPackets');
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  const packetsPath = path.join(dir, 'packets.yaml');
  const keyPath = path.join(dir, 'key.yaml');
  const publicDoc = { schema: result.schema, seed: result.seed, packets: result.packets };
  const privateDoc = { schema: result.schema, seed: result.seed, salt: storedSalt, key: result.key };
  if (Array.isArray(result.leaks)) privateDoc.leaks = result.leaks;
  writeAtomic(packetsPath, YAML.stringify(publicDoc, { lineWidth: 0 }));
  writeAtomic(keyPath, YAML.stringify(privateDoc, { lineWidth: 0 }), 0o600);
  return { packets: packetsPath, key: keyPath };
}

/** Read a written blind set and check the key file mode, salt placement and key integrity. */
export function loadBlindSet(dir) {
  requireString(dir, 'dir');
  const packetsPath = path.join(dir, 'packets.yaml');
  const keyPath = path.join(dir, 'key.yaml');
  const stats = fs.statSync(keyPath);
  const mode = stats.mode & 0o777;
  if (process.platform !== 'win32' && mode !== 0o600) throw new Error(`${keyPath}: expected mode 0600, found 0${mode.toString(8)}`);
  const packetsDoc = YAML.parse(fs.readFileSync(packetsPath, 'utf8'));
  const keyDoc = YAML.parse(fs.readFileSync(keyPath, 'utf8'));
  if (packetsDoc === null || typeof packetsDoc !== 'object') throw new Error(`${packetsPath}: expected a YAML mapping`);
  if (keyDoc === null || typeof keyDoc !== 'object') throw new Error(`${keyPath}: expected a YAML mapping`);
  if (Object.prototype.hasOwnProperty.call(packetsDoc, 'salt')) throw new Error(`${packetsPath}: must not contain the private salt`);
  if (keyDoc.salt !== undefined && (typeof keyDoc.salt !== 'string' || keyDoc.salt === '')) throw new Error(`${keyPath}: salt must be a non-empty string`);
  validateKeyIntegrity(packetsDoc.packets, keyDoc.key);
  if (packetsDoc.schema !== keyDoc.schema) throw new Error('packets.yaml and key.yaml disagree on schema');
  if (packetsDoc.seed !== keyDoc.seed) throw new Error('packets.yaml and key.yaml disagree on seed');
  const result = { schema: packetsDoc.schema, seed: packetsDoc.seed, packets: packetsDoc.packets, key: keyDoc.key };
  if (Array.isArray(keyDoc.leaks)) result.leaks = keyDoc.leaks;
  if (keyDoc.salt !== undefined) blindSalts.set(result, keyDoc.salt);
  return result;
}
