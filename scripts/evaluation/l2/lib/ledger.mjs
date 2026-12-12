// Deterministic L2 budget ledger (16-resource-estimates.md §5, cost controls 1-2).
//
// A paid call is reserved at its worst-case price before it is made and the
// reservation is reconciled against measured usage afterwards. A reservation is
// only ever released by reconciliation with measured usage; if the provider
// reports none, the reservation is kept.
//
// Each entry stores the terms it was reserved under (token upper bounds, prices
// and the price-table version) so reconciliation cannot be done with different
// prices or beyond the reserved bounds.
//
// Money is accumulated as integer micro-dollars so sums and cap comparisons do
// not drift, and is exposed rounded to 6 decimals. No model calls, no I/O.

const SCALE = 1_000_000;
const LEDGER_SCHEMA = 'junamis.l2_budget_ledger.v1';
const ENTRY_STATUSES = ['reserved', 'reconciled', 'unreconciled'];

const isPlainObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const isFiniteNumber = (value) => typeof value === 'number' && Number.isFinite(value);
const isMoney = (value) => isFiniteNumber(value) && value >= 0 && Number(value.toFixed(6)) === value;
const isTokenCount = (value) => Number.isInteger(value) && value >= 0;
const isPrice = (value) => isFiniteNumber(value) && value >= 0;

// Convert USD to integer micro-dollars. Tokens * price-per-million is already
// in micro-dollars, so the same rounding is used for computed amounts and sums.
function toMicros(amount) {
  return Math.round(amount * SCALE);
}

function fromMicros(micros) {
  return micros / SCALE;
}

function formatUsd(micros) {
  return (micros / SCALE).toFixed(6);
}

// Worst-case USD in micro-dollars for a call: input upper bound and maximum
// output, priced separately.
function worstCaseMicros(inputTokensUpperBound, maxOutputTokens, priceInPerMillion, priceOutPerMillion) {
  return Math.round(inputTokensUpperBound * priceInPerMillion + maxOutputTokens * priceOutPerMillion);
}

// Outstanding reservations (reserved and unreconciled) and reconciled spend.
// An entry is counted in exactly one of the two buckets.
function totalsOf(entries) {
  let reserved = 0;
  let spent = 0;
  for (const entry of entries) {
    if (!isPlainObject(entry)) continue;
    if (entry.status === 'reconciled') {
      if (isFiniteNumber(entry.actual_usd)) spent += toMicros(entry.actual_usd);
    } else if (entry.status === 'reserved' || entry.status === 'unreconciled') {
      if (isFiniteNumber(entry.reserved_usd)) reserved += toMicros(entry.reserved_usd);
    }
  }
  return { reserved, spent };
}

function refreshTotals(ledger) {
  const { reserved, spent } = totalsOf(ledger.entries);
  ledger.reserved_usd = fromMicros(reserved);
  ledger.spent_usd = fromMicros(spent);
}

// Shared document validation. `enforceCap` is true for validateLedger; the
// structural assertion used before a mutation omits only the cap relation so
// reserve/reconcile can report a cap error that names the offending call.
function ledgerErrors(doc, { enforceCap = true } = {}) {
  const errors = [];
  if (!isPlainObject(doc)) return ['ledger must be an object'];

  if (doc.schema !== LEDGER_SCHEMA) errors.push(`schema must be ${LEDGER_SCHEMA}`);
  const capValid = isMoney(doc.cap_usd) && doc.cap_usd > 0;
  if (!capValid) errors.push('cap_usd must be a positive number rounded to 6 decimals');
  if (typeof doc.price_table_version !== 'string' || doc.price_table_version.length === 0) {
    errors.push('price_table_version must be a non-empty string');
  }
  for (const field of ['reserved_usd', 'spent_usd']) {
    if (!isMoney(doc[field])) errors.push(`${field} must be a non-negative number rounded to 6 decimals`);
  }
  if (!Array.isArray(doc.entries)) {
    errors.push('entries must be an array');
    return errors;
  }

  const ids = new Set();
  let reserved = 0;
  let spent = 0;
  doc.entries.forEach((entry, index) => {
    const at = `entries[${index}]`;
    if (!isPlainObject(entry)) {
      errors.push(`${at} must be an object`);
      return;
    }
    if (typeof entry.id !== 'string' || entry.id.length === 0) errors.push(`${at}.id must be a non-empty string`);
    else if (ids.has(entry.id)) errors.push(`${at}.id duplicates ${entry.id}`);
    else ids.add(entry.id);
    if (typeof entry.label !== 'string' || entry.label.length === 0) errors.push(`${at}.label must be a non-empty string`);
    if (typeof entry.created_at !== 'string' || Number.isNaN(Date.parse(entry.created_at))) {
      errors.push(`${at}.created_at must be an ISO timestamp`);
    }
    for (const field of ['input_tokens_upper', 'max_output_tokens']) {
      if (entry[field] !== undefined && !isTokenCount(entry[field])) errors.push(`${at}.${field} must be a non-negative integer`);
    }
    for (const field of ['price_in_per_million', 'price_out_per_million']) {
      if (entry[field] !== undefined && !isPrice(entry[field])) errors.push(`${at}.${field} must be a non-negative number`);
    }
    if (entry.price_table_version !== undefined && (typeof entry.price_table_version !== 'string' || entry.price_table_version.length === 0)) {
      errors.push(`${at}.price_table_version must be a non-empty string`);
    }

    if (!ENTRY_STATUSES.includes(entry.status)) {
      errors.push(`${at}.status must be one of ${ENTRY_STATUSES.join(', ')}`);
      return;
    }
    if (!isMoney(entry.reserved_usd)) errors.push(`${at}.reserved_usd must be a non-negative number rounded to 6 decimals`);

    if (entry.status === 'reconciled') {
      if (!isMoney(entry.actual_usd)) errors.push(`${at}: reconciled entry requires actual_usd`);
      else spent += toMicros(entry.actual_usd);
    } else {
      if (entry.actual_usd !== null && entry.actual_usd !== undefined) {
        errors.push(`${at}: ${entry.status} entry must not have actual_usd`);
      }
      if (isMoney(entry.reserved_usd)) reserved += toMicros(entry.reserved_usd);
      if (entry.status === 'unreconciled' && (typeof entry.reason !== 'string' || entry.reason.length === 0)) {
        errors.push(`${at}: unreconciled entry requires a reason`);
      }
    }
  });

  if (isMoney(doc.reserved_usd) && toMicros(doc.reserved_usd) !== reserved) {
    errors.push('reserved_usd does not match the outstanding entry reservations');
  }
  if (isMoney(doc.spent_usd) && toMicros(doc.spent_usd) !== spent) {
    errors.push('spent_usd does not match the reconciled entry actuals');
  }
  if (enforceCap && capValid && reserved + spent > toMicros(doc.cap_usd)) {
    errors.push('reserved_usd + spent_usd exceeds cap_usd');
  }
  return errors;
}

export function validateLedger(doc) {
  return ledgerErrors(doc);
}

function assertLedger(ledger) {
  const errors = ledgerErrors(ledger, { enforceCap: false });
  if (errors.length > 0) throw new TypeError(`invalid ledger: ${errors.join('; ')}`);
}

function nextEntryId(entries) {
  const used = new Set(entries.map((entry) => entry?.id));
  let n = 1;
  while (used.has(`L${String(n).padStart(6, '0')}`)) n += 1;
  return `L${String(n).padStart(6, '0')}`;
}

// Apply a mutation to a draft first and only replay it on the live ledger when
// the draft validates. The replay keeps entry object references stable for
// callers while guaranteeing that an invalid ledger is never written.
function applyLedgerMutation(ledger, mutate) {
  const draft = {
    ...ledger,
    entries: ledger.entries.map((entry) => ({ ...entry }))
  };
  mutate(draft);
  refreshTotals(draft);
  const errors = validateLedger(draft);
  if (errors.length > 0) throw new Error(`refusing to write an invalid ledger: ${errors.join('; ')}`);
  mutate(ledger);
  refreshTotals(ledger);
}

export function createLedger({ cap_usd, price_table_version } = {}) {
  if (!isPrice(cap_usd) || toMicros(cap_usd) <= 0) throw new TypeError('cap_usd must be a positive number');
  if (typeof price_table_version !== 'string' || price_table_version.length === 0) {
    throw new TypeError('price_table_version must be a non-empty string');
  }
  const ledger = {
    schema: LEDGER_SCHEMA,
    cap_usd: fromMicros(toMicros(cap_usd)),
    price_table_version,
    reserved_usd: 0,
    spent_usd: 0,
    entries: []
  };
  const errors = validateLedger(ledger);
  if (errors.length > 0) throw new Error(`refusing to create an invalid ledger: ${errors.join('; ')}`);
  return ledger;
}

export function reserve(ledger, { label, inputTokensUpperBound, maxOutputTokens, priceInPerMillion, priceOutPerMillion } = {}) {
  assertLedger(ledger);
  if (typeof label !== 'string' || label.length === 0) throw new TypeError('label must be a non-empty string');
  if (!isTokenCount(inputTokensUpperBound)) throw new TypeError('inputTokensUpperBound must be a non-negative integer');
  if (!isTokenCount(maxOutputTokens)) throw new TypeError('maxOutputTokens must be a non-negative integer');
  if (!isPrice(priceInPerMillion)) throw new TypeError('priceInPerMillion must be a non-negative number');
  if (!isPrice(priceOutPerMillion)) throw new TypeError('priceOutPerMillion must be a non-negative number');

  const worstCase = worstCaseMicros(inputTokensUpperBound, maxOutputTokens, priceInPerMillion, priceOutPerMillion);
  const { reserved, spent } = totalsOf(ledger.entries);
  const capMicros = toMicros(ledger.cap_usd);
  if (reserved + spent + worstCase > capMicros) {
    throw new Error(`budget cap exceeded: reserved ${formatUsd(reserved)} + spent ${formatUsd(spent)} + worst case ${formatUsd(worstCase)} > cap ${formatUsd(capMicros)}`);
  }

  const entry = {
    id: nextEntryId(ledger.entries),
    label,
    status: 'reserved',
    input_tokens_upper: inputTokensUpperBound,
    max_output_tokens: maxOutputTokens,
    price_in_per_million: priceInPerMillion,
    price_out_per_million: priceOutPerMillion,
    price_table_version: ledger.price_table_version,
    reserved_usd: fromMicros(worstCase),
    actual_usd: null,
    created_at: new Date().toISOString()
  };
  applyLedgerMutation(ledger, (target) => { target.entries.push(entry); });
  return entry;
}

export function reconcile(ledger, entryId, usage = {}) {
  assertLedger(ledger);
  const index = ledger.entries.findIndex((candidate) => candidate?.id === entryId);
  if (index === -1) throw new Error(`unknown ledger entry: ${entryId}`);
  const entry = ledger.entries[index];
  if (entry.status === 'reconciled') throw new Error(`ledger entry already reconciled: ${entryId}`);
  if (!isPlainObject(usage)) throw new TypeError('usage must be an object');

  if (usage.missing === true) {
    // No measured usage: keep the reservation, flag the entry for follow-up.
    const reason = typeof usage.reason === 'string' && usage.reason.length > 0 ? usage.reason : 'usage not reported';
    applyLedgerMutation(ledger, (target) => {
      const current = target.entries[index];
      current.status = 'unreconciled';
      current.actual_usd = null;
      current.reason = reason;
    });
    return ledger.entries[index];
  }

  if (!isTokenCount(usage.actualInputTokens)) throw new TypeError('actualInputTokens must be a non-negative integer');
  if (!isTokenCount(usage.actualOutputTokens)) throw new TypeError('actualOutputTokens must be a non-negative integer');
  if (!isPrice(usage.priceInPerMillion)) throw new TypeError('priceInPerMillion must be a non-negative number');
  if (!isPrice(usage.priceOutPerMillion)) throw new TypeError('priceOutPerMillion must be a non-negative number');

  if (!isTokenCount(entry.input_tokens_upper) || !isTokenCount(entry.max_output_tokens)
    || !isPrice(entry.price_in_per_million) || !isPrice(entry.price_out_per_million)) {
    throw new Error(`ledger entry ${entryId} has no stored reservation terms; cannot reconcile`);
  }
  if (usage.priceInPerMillion !== entry.price_in_per_million || usage.priceOutPerMillion !== entry.price_out_per_million) {
    throw new Error(
      `price mismatch for ${entryId}: reserved at in ${entry.price_in_per_million} / out ${entry.price_out_per_million}`
      + ` (${entry.price_table_version ?? 'unknown price table'}), got in ${usage.priceInPerMillion} / out ${usage.priceOutPerMillion}`
    );
  }
  if (usage.actualInputTokens > entry.input_tokens_upper) {
    throw new Error(`actualInputTokens ${usage.actualInputTokens} exceeds the reserved upper bound ${entry.input_tokens_upper}`);
  }
  if (usage.actualOutputTokens > entry.max_output_tokens) {
    throw new Error(`actualOutputTokens ${usage.actualOutputTokens} exceeds the reserved maximum ${entry.max_output_tokens}`);
  }

  // Recompute from the stored terms, never from caller-supplied prices.
  const actual = worstCaseMicros(usage.actualInputTokens, usage.actualOutputTokens, entry.price_in_per_million, entry.price_out_per_million);
  const { reserved, spent } = totalsOf(ledger.entries);
  const capMicros = toMicros(ledger.cap_usd);
  const projected = spent + actual + (reserved - toMicros(entry.reserved_usd));
  if (projected > capMicros) {
    throw new Error(`reconciled actual ${formatUsd(actual)} would exceed cap: projected ${formatUsd(projected)} > cap ${formatUsd(capMicros)}`);
  }

  applyLedgerMutation(ledger, (target) => {
    const current = target.entries[index];
    current.status = 'reconciled';
    current.actual_usd = fromMicros(actual);
    delete current.reason;
  });
  return ledger.entries[index];
}

export function ledgerStatus(ledger) {
  assertLedger(ledger);
  const { reserved, spent } = totalsOf(ledger.entries);
  const capMicros = toMicros(ledger.cap_usd);
  const entriesByStatus = Object.fromEntries(ENTRY_STATUSES.map((status) => [status, 0]));
  for (const entry of ledger.entries) {
    if (entry && Object.hasOwn(entriesByStatus, entry.status)) entriesByStatus[entry.status] += 1;
  }
  return {
    cap_usd: fromMicros(capMicros),
    reserved_usd: fromMicros(reserved),
    spent_usd: fromMicros(spent),
    remaining_usd: fromMicros(capMicros - reserved - spent),
    entries_by_status: entriesByStatus
  };
}
