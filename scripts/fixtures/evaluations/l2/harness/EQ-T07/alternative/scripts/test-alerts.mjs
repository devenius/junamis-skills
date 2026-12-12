import { readFile, readdir } from 'node:fs/promises';

const ROOT = new URL('..', import.meta.url);
const STATUS = ['clear', 'warning', 'critical'];
const CONSTANTS = { CLEAR: 0, WARNING: 1, CRITICAL: 2 };
const PRECEDENCE = { '||': 1, '&&': 2, '==': 3, '!=': 3, '>': 4, '<': 4, '>=': 4, '<=': 4, '+': 5, '-': 5, '*': 6, '/': 6, '%': 6 };
const TOKEN = /\s*(\d+(?:\.\d+)?|\$[A-Za-z_][A-Za-z0-9_]*|&&|\|\||==|!=|>=|<=|[()+\-*/%<>])/y;

function tokenize(expression) {
  TOKEN.lastIndex = 0;
  const tokens = [];
  let match;
  while ((match = TOKEN.exec(expression))) tokens.push(match[1]);
  if (tokens.join('') !== expression.replace(/\s+/g, '')) throw new Error(`cannot tokenize ${expression}`);
  return tokens;
}

// Infix to reverse Polish notation, then evaluate the stack.
function toRpn(tokens) {
  const output = [];
  const stack = [];
  for (const token of tokens) {
    if (/^\d/.test(token) || token.startsWith('$')) {
      output.push(token);
    } else if (token === '(') {
      stack.push(token);
    } else if (token === ')') {
      while (stack.length && stack.at(-1) !== '(') output.push(stack.pop());
      if (stack.pop() !== '(') throw new Error('unbalanced parentheses');
    } else {
      while (stack.length && stack.at(-1) !== '(' && PRECEDENCE[stack.at(-1)] >= PRECEDENCE[token]) output.push(stack.pop());
      stack.push(token);
    }
  }
  while (stack.length) {
    const token = stack.pop();
    if (token === '(') throw new Error('unbalanced parentheses');
    output.push(token);
  }
  return output;
}

function apply(operator, left, right) {
  switch (operator) {
    case '||': return left || right;
    case '&&': return left && right;
    case '==': return Number(left) === Number(right);
    case '!=': return Number(left) !== Number(right);
    case '>': return left > right;
    case '<': return left < right;
    case '>=': return left >= right;
    case '<=': return left <= right;
    case '+': return left + right;
    case '-': return left - right;
    case '*': return left * right;
    case '/': return left / right;
    case '%': return left % right;
    default: throw new Error(`unknown operator ${operator}`);
  }
}

function evaluate(expression, variables) {
  const stack = [];
  for (const token of toRpn(tokenize(expression))) {
    if (/^\d/.test(token)) {
      stack.push(Number(token));
    } else if (token.startsWith('$')) {
      const name = token.slice(1);
      if (!(name in variables)) throw new Error(`unknown $${name} in ${expression}`);
      stack.push(variables[name]);
    } else {
      const right = stack.pop();
      const left = stack.pop();
      stack.push(apply(token, left, right));
    }
  }
  if (stack.length !== 1) throw new Error(`expression did not reduce to one value: ${expression}`);
  return stack[0];
}

function parseHealth(text) {
  const alarms = [];
  let current = null;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const head = /^(alarm|template):\s*(.+)$/.exec(line);
    if (head) {
      current = { name: head[2].trim() };
      alarms.push(current);
      continue;
    }
    const field = /^([a-z_]+):\s*(.+)$/.exec(line);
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

let failed = 0;
for (const testCase of spec.cases) {
  const alarm = byName.get(testCase.alarm);
  if (!alarm?.warn) {
    console.error(`FAIL ${testCase.alarm}: alarm or warn expression missing`);
    failed += 1;
    continue;
  }
  let status = 0;
  const observed = [];
  for (const value of testCase.series) {
    const variables = { this: value, status, ...CONSTANTS };
    const warn = Boolean(evaluate(alarm.warn, variables));
    const crit = alarm.crit ? Boolean(evaluate(alarm.crit, variables)) : false;
    status = crit ? 2 : warn ? 1 : 0;
    observed.push(STATUS[status]);
  }
  const ok = JSON.stringify(observed) === JSON.stringify(testCase.expected);
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${testCase.alarm}`);
  if (!ok) {
    failed += 1;
    console.log(`  expected ${testCase.expected.join(',')}`);
    console.log(`  observed ${observed.join(',')}`);
  }
}

if (failed > 0) {
  console.error(`${failed} alarm expression case(s) failed`);
  process.exit(1);
}
console.log(`${spec.cases.length} alarm expression cases passed`);
