import test from 'node:test';
import assert from 'node:assert/strict';
import { parseFiniteNumber, deepFreeze } from '../src/util.js';

test('parseFiniteNumber accepts finite numbers and decimal strings', () => {
  assert.equal(parseFiniteNumber(42), 42);
  assert.equal(parseFiniteNumber(-0.5), -0.5);
  assert.equal(parseFiniteNumber(' 3.5 '), 3.5);
  assert.equal(parseFiniteNumber('-1e3'), -1000);
  assert.equal(parseFiniteNumber('.5'), 0.5);
});

test('parseFiniteNumber rejects values that Number() would coerce', () => {
  // Number('') === 0, Number(false) === 0, Number(null) === 0, Number([1]) === 1.
  for (const value of [null, undefined, true, false, [], [1], {}, '']) {
    assert.equal(parseFiniteNumber(value), null, `expected ${JSON.stringify(value)} to be rejected`);
  }
});

test('parseFiniteNumber rejects non-finite and non-decimal values', () => {
  for (const value of ['Infinity', '-Infinity', 'NaN', '0x10', '1_000', '1,5', '12px']) {
    assert.equal(parseFiniteNumber(value), null, `expected ${value} to be rejected`);
  }
  assert.equal(parseFiniteNumber(NaN), null);
  assert.equal(parseFiniteNumber(Infinity), null);
});

test('deepFreeze freezes nested objects and arrays', () => {
  const value = deepFreeze({ a: { b: [1, { c: 2 }] } });
  assert.ok(Object.isFrozen(value));
  assert.ok(Object.isFrozen(value.a));
  assert.ok(Object.isFrozen(value.a.b));
  assert.ok(Object.isFrozen(value.a.b[1]));
  assert.throws(() => { value.a.b[1].c = 3; }, TypeError);
});

test('deepFreeze tolerates cycles', () => {
  const node = { name: 'root' };
  node.self = node;
  assert.doesNotThrow(() => deepFreeze(node));
  assert.ok(Object.isFrozen(node));
});
