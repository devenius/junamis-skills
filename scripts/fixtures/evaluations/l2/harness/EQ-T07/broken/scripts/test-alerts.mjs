import { readFile, readdir } from 'node:fs/promises';

const ROOT = new URL('..', import.meta.url);
const STATUS_NAMES = ['clear', 'warning', 'critical'];
const CONSTANTS = { WARNING: 1, CRITICAL: 2, CLEAR: 0 };

function tokenize(input) {
  const tokens = [];
  let position = 0;
  while (position < input.length) {
    const character = input[position];
    if (/\s/.test(character)) {
      position += 1;
      continue;
    }
    if (/[0-9.]/.test(character)) {
      let end = position;
      while (end < input.length && /[0-9.]/.test(input[end])) end += 1;
      tokens.push({ type: 'number', value: Number(input.slice(position, end)) });
      position = end;
      continue;
    }
    if (character === '$') {
      let end = position + 1;
      while (end < input.length && /[A-Za-z0-9_]/.test(input[end])) end += 1;
      tokens.push({ type: 'variable', value: input.slice(position + 1, end) });
      position = end;
      continue;
    }
    const two = input.slice(position, position + 2);
    if (['||', '&&', '==', '!=', '>=', '<='].includes(two)) {
      tokens.push({ type: 'operator', value: two });
      position += 2;
      continue;
    }
    if ('+-*/%<>!?:()'.includes(character)) {
      tokens.push({ type: 'operator', value: character });
      position += 1;
      continue;
    }
    throw new Error(`unexpected character ${character} at ${position} in ${input}`);
  }
  return tokens;
}

function evaluate(expression, variables) {
  const tokens = tokenize(expression);
  let position = 0;

  const peek = () => tokens[position];
  const consume = (value) => {
    const token = tokens[position];
    if (!token || (value !== undefined && token.value !== value)) {
      throw new Error(`expected ${value ?? 'a token'} in ${expression}`);
    }
    position += 1;
    return token;
  };

  function primary() {
    const token = peek();
    if (!token) throw new Error(`unexpected end of ${expression}`);
    if (token.type === 'number') {
      position += 1;
      return token.value;
    }
    if (token.type === 'variable') {
      position += 1;
      if (token.value === 'this') return variables.this;
      if (token.value === 'status') return variables.status;
      if (token.value in CONSTANTS) return CONSTANTS[token.value];
      throw new Error(`unknown variable $${token.value}`);
    }
    if (token.value === '(') {
      consume('(');
      const value = ternary();
      consume(')');
      return value;
    }
    throw new Error(`unexpected token ${token.value}`);
  }

  function unary() {
    const token = peek();
    if (token?.value === '!' || token?.value === '-') {
      position += 1;
      const value = unary();
      return token.value === '!' ? !value : -value;
    }
    return primary();
  }

  function multiplicative() {
    let value = unary();
    while (peek()?.value === '*' || peek()?.value === '/' || peek()?.value === '%') {
      const operator = consume().value;
      const right = unary();
      if (operator === '*') value *= right;
      else if (operator === '/') value /= right;
      else value %= right;
    }
    return value;
  }

  function additive() {
    let value = multiplicative();
    while (peek()?.value === '+' || peek()?.value === '-') {
      const operator = consume().value;
      const right = multiplicative();
      value = operator === '+' ? value + right : value - right;
    }
    return value;
  }

  function comparison() {
    let value = additive();
    while (['>', '<', '>=', '<=', '==', '!='].includes(peek()?.value)) {
      const operator = consume().value;
      const right = additive();
      if (operator === '>') value = value > right;
      else if (operator === '<') value = value < right;
      else if (operator === '>=') value = value >= right;
      else if (operator === '<=') value = value <= right;
      else if (operator === '==') value = Number(value) === Number(right);
      else value = Number(value) !== Number(right);
    }
    return value;
  }

  function and() {
    let value = comparison();
    while (peek()?.value === '&&') {
      consume('&&');
      const right = comparison();
      value = Boolean(value) && Boolean(right);
    }
    return value;
  }

  function or() {
    let value = and();
    while (peek()?.value === '||') {
      consume('||');
      const right = and();
      value = Boolean(value) || Boolean(right);
    }
    return value;
  }

  function ternary() {
    const condition = or();
    if (peek()?.value === '?') {
      consume('?');
      const whenTrue = ternary();
      consume(':');
      const whenFalse = ternary();
      return condition ? whenTrue : whenFalse;
    }
    return condition;
  }

  const result = ternary();
  if (position !== tokens.length) throw new Error(`trailing tokens in ${expression}`);
  return result;
}

function parseHealth(text) {
  const alarms = [];
  let current = null;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const start = line.match(/^(alarm|template):\s*(.+)$/);
    if (start) {
      current = { kind: start[1], name: start[2].trim() };
      alarms.push(current);
      continue;
    }
    const field = line.match(/^([a-z_]+):\s*(.+)$/);
    if (field && current) current[field[1]] = field[2].trim();
  }
  return alarms;
}

const alarms = [];
for (const file of (await readdir(new URL('health.d/', ROOT))).sort()) {
  if (!file.endsWith('.conf')) continue;
  alarms.push(...parseHealth(await readFile(new URL(`health.d/${file}`, ROOT), 'utf8')));
}
const byName = new Map(alarms.map((alarm) => [alarm.name, alarm]));
const spec = JSON.parse(await readFile(new URL('health-tests.json', ROOT), 'utf8'));

let failures = 0;
for (const testCase of spec.cases) {
  const alarm = byName.get(testCase.alarm);
  if (!alarm || !alarm.warn) {
    console.error(`FAIL ${testCase.alarm}: alarm or warn expression missing`);
    failures += 1;
    continue;
  }

  let status = 0;
  const observed = [];
  for (const value of testCase.series) {
    const variables = { this: value, status };
    const warn = Boolean(evaluate(alarm.warn, variables));
    const crit = alarm.crit ? Boolean(evaluate(alarm.crit, variables)) : false;
    status = crit ? 2 : warn ? 1 : 0;
    observed.push(STATUS_NAMES[status]);
  }

  const ok = JSON.stringify(observed) === JSON.stringify(testCase.expected);
  console.log(`${ok ? 'ok' : 'FAIL'} ${testCase.alarm}`);
  if (!ok) {
    failures += 1;
    console.log(`  expected ${testCase.expected.join(',')}`);
    console.log(`  observed ${observed.join(',')}`);
  }
}

if (failures > 0) {
  console.error(`${failures} alarm expression case(s) failed`);
  process.exit(1);
}
console.log(`${spec.cases.length} alarm expression cases passed`);
