// Strict value helpers.
//
// `Number(value)` coerces booleans, null, arrays and blank strings into
// numbers (`Number('') === 0`, `Number(false) === 0`, `Number([1]) === 1`).
// That is fine for arithmetic and wrong for validating untrusted input, so
// these helpers reject anything that is not an unambiguous finite number.

const DECIMAL = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/;

/**
 * Parse a finite number from a number or a decimal string.
 * Returns null instead of NaN/Infinity or a coerced value.
 */
export function parseFiniteNumber(value) {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null;
  }
  if (typeof value !== 'string') return null;
  const text = value.trim();
  if (!DECIMAL.test(text)) return null;
  const parsed = Number(text);
  return Number.isFinite(parsed) ? parsed : null;
}

/**
 * Recursively freeze an object graph, tolerating cycles.
 * Returns the same value so callers can wrap an expression.
 */
export function deepFreeze(value, seen = new WeakSet()) {
  if (value === null || typeof value !== 'object') return value;
  if (seen.has(value)) return value;
  seen.add(value);
  for (const key of Object.keys(value)) deepFreeze(value[key], seen);
  return Object.freeze(value);
}
