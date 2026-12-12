// Deterministic randomization for L2 run order and blinded answer packets.
// It never calls a model: the same input and seed always produce the same output.

/** mulberry32 PRNG: returns a function producing floats in [0, 1). */
export function mulberry32(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Fisher-Yates shuffle on a copy; the input array is not mutated. */
export function shuffle(items, rng) {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function conditionSlug(name) {
  return String(name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'condition';
}

/**
 * Build every task x condition x repetition run.
 * Conditions are shuffled inside each task/repetition block, then blocks are
 * shuffled to assign execution_order 1..N.
 */
export function randomizeRuns(def) {
  const { seed, algorithm } = def.randomization;
  const rng = mulberry32(seed);
  const usedSlugs = new Set();
  const conditions = def.conditions.map((condition) => {
    const base = conditionSlug(condition.name);
    let slug = base;
    let suffix = 2;
    while (usedSlugs.has(slug)) slug = `${base}-${suffix++}`;
    usedSlugs.add(slug);
    return { name: condition.name, slug };
  });

  const blocks = [];
  for (const task of def.tasks) {
    for (let repetition = 1; repetition <= def.repetitions; repetition++) {
      blocks.push({ task, repetition, conditions: shuffle(conditions, rng) });
    }
  }

  const runs = [];
  let executionOrder = 1;
  for (const block of shuffle(blocks, rng)) {
    for (const condition of block.conditions) {
      runs.push({
        run_id: `${block.task}-${condition.slug}-r${String(block.repetition).padStart(2, '0')}`,
        task: block.task,
        condition: condition.name,
        repetition: block.repetition,
        execution_order: executionOrder++
      });
    }
  }

  return { seed, algorithm, runs };
}

// Fields that identify the answerer, its condition or the run. They never
// reach a judge packet; the private key keeps the mapping.
const ANSWER_METADATA = new Set([
  'answer_id', 'packet_id', 'run_id', 'task', 'task_id', 'condition', 'condition_name',
  'repetition', 'execution_order', 'model', 'model_id', 'provider', 'role', 'judge', 'judge_id', 'judges',
  'skills', 'seed', 'algorithm', 'metadata', 'timestamp', 'created_at', 'duration_ms',
  'cost_usd', 'tokens_in', 'tokens_out'
]);

function nextPacketId(rng, used) {
  for (;;) {
    const value = Math.floor(rng() * 0x100000000) >>> 0;
    const id = `ans-${value.toString(16).padStart(8, '0')}`;
    if (!used.has(id)) {
      used.add(id);
      return id;
    }
  }
}

function judgeIds(judges, label) {
  if (!Array.isArray(judges)) throw new TypeError(`${label} must be an array`);
  const ids = judges.map((judge, index) => {
    const id = typeof judge === 'string' ? judge : judge?.id;
    if (typeof id !== 'string' || !id) throw new TypeError(`${label}[${index}] must be a judge ID or an object with an id`);
    return id;
  });
  if (new Set(ids).size !== ids.length) throw new TypeError(`${label} must not contain duplicate judge IDs`);
  return ids;
}

/**
 * Turn labelled answers into neutral, shuffled judge packets.
 * Returns the packets, the private key packet_id -> answer_id and, when a
 * judge panel is supplied, judge_order: packet_id -> shuffled judge IDs.
 * The panel comes from the optional third argument (an array or
 * { judges }) or from an answer's own `judges` list.
 */
export function randomizeAnswers(answers, seed, options = {}) {
  if (!Array.isArray(answers)) throw new TypeError('answers must be an array');
  const settings = options ?? {};
  const defaultJudges = judgeIds(Array.isArray(settings) ? settings : (settings.judges ?? []), 'judges');
  const rng = mulberry32(seed);
  const used = new Set();
  const seenAnswers = new Set();
  const key = {};
  const judgeOrder = {};
  const packets = answers.map((answer, index) => {
    if (answer === null || typeof answer !== 'object' || Array.isArray(answer)) {
      throw new TypeError(`answer ${index + 1} must be an object`);
    }
    const answerId = answer.answer_id;
    if (typeof answerId !== 'string' || !answerId) throw new TypeError(`answer ${index + 1} needs an answer_id`);
    if (seenAnswers.has(answerId)) throw new TypeError(`duplicate answer_id: ${answerId}`);
    seenAnswers.add(answerId);
    const packetId = nextPacketId(rng, used);
    key[packetId] = answerId;
    const panel = answer.judges === undefined ? defaultJudges : judgeIds(answer.judges, `answer ${index + 1} judges`);
    if (panel.length) judgeOrder[packetId] = shuffle(panel, rng);
    const packet = { packet_id: packetId };
    for (const [field, value] of Object.entries(answer)) {
      if (ANSWER_METADATA.has(field)) continue;
      packet[field] = value;
    }
    return packet;
  });
  const result = { seed, packets: shuffle(packets, rng), key };
  if (Object.keys(judgeOrder).length) result.judge_order = judgeOrder;
  return result;
}
