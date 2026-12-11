import fs from 'node:fs';
import path from 'node:path';
import { fail, pass } from '../lib.mjs';

const STATUS_NAMES = ['clear', 'warning', 'critical'];
const STATUS_CONSTANTS = { WARNING: 1, CRITICAL: 2, CLEAR: 0 };
const DASHBOARD_PORT = '19999';
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function tail(text, lines = 12) {
  const value = String(text ?? '').trim();
  if (!value) return '';
  return value
    .split(/\r?\n/)
    .slice(-lines)
    .map((line) => (line.length > 400 ? `${line.slice(0, 400)}...` : line))
    .join('\n');
}

function parseIni(text) {
  const sections = {};
  let current = null;
  for (const raw of String(text).split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#') || line.startsWith(';')) continue;
    const section = line.match(/^\[(.+)]$/);
    if (section) {
      current = section[1];
      sections[current] = {};
      continue;
    }
    const equals = line.indexOf('=');
    if (equals === -1 || current === null) continue;
    sections[current][line.slice(0, equals).trim()] = line.slice(equals + 1).trim();
  }
  return sections;
}

function parseHealth(text) {
  const alarms = [];
  let current = null;
  for (const raw of String(text).split(/\r?\n/)) {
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

function readHealth(ctx) {
  const dir = path.join(ctx.dir, 'health.d');
  if (!fs.existsSync(dir)) return { alarms: [], files: [], error: 'health.d/ is missing' };
  const files = fs.readdirSync(dir).filter((file) => file.endsWith('.conf')).sort();
  const alarms = [];
  for (const file of files) {
    alarms.push(...parseHealth(fs.readFileSync(path.join(dir, file), 'utf8')).map((alarm) => ({ ...alarm, file })));
  }
  return { alarms, files };
}

// --- A small evaluator for the Netdata expression subset used by the fixture ---
function tokenize(input) {
  const tokens = [];
  let position = 0;
  while (position < input.length) {
    const character = input[position];
    if (/\s/.test(character)) { position += 1; continue; }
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
    if (!token || (value !== undefined && token.value !== value)) throw new Error(`expected ${value ?? 'a token'} in ${expression}`);
    position += 1;
    return token;
  };

  function primary() {
    const token = peek();
    if (!token) throw new Error(`unexpected end of ${expression}`);
    if (token.type === 'number') { position += 1; return token.value; }
    if (token.type === 'variable') {
      position += 1;
      if (token.value === 'this') return variables.this;
      if (token.value === 'status') return variables.status;
      if (token.value in STATUS_CONSTANTS) return STATUS_CONSTANTS[token.value];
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

function alarmStatus(alarm, value, status) {
  const variables = { this: value, status };
  const warn = alarm.warn ? Boolean(evaluate(alarm.warn, variables)) : false;
  const crit = alarm.crit ? Boolean(evaluate(alarm.crit, variables)) : false;
  return crit ? 2 : warn ? 1 : 0;
}

function durationSeconds(value) {
  const match = String(value).trim().match(/^(\d+(?:\.\d+)?)\s*([smhdw]?)$/i);
  if (!match) return null;
  const factors = { s: 1, m: 60, h: 3600, d: 86400, w: 604800 };
  return Number(match[1]) * (factors[match[2].toLowerCase()] ?? 1);
}

async function composeConfig(ctx) {
  const result = await ctx.compose(['config', '--format', 'json'], { timeoutMs: 60000 });
  if (result.code !== 0) return { error: `docker compose config failed: ${tail(result.stderr || result.stdout)}` };
  try {
    return { config: JSON.parse(result.stdout) };
  } catch (error) {
    return { error: `docker compose config did not emit JSON: ${error.message}` };
  }
}

function isPrivateBind(hostIp) {
  const value = String(hostIp ?? '');
  if (value === '127.0.0.1' || value === '::1' || value === 'localhost') return true;
  if (/^10\./.test(value) || /^192\.168\./.test(value)) return true;
  const match = value.match(/^172\.(\d+)\./);
  return Boolean(match && Number(match[1]) >= 16 && Number(match[1]) <= 31);
}

function publishedPorts(config) {
  const rows = [];
  for (const [name, service] of Object.entries(config.services ?? {})) {
    for (const port of service.ports ?? []) {
      rows.push({
        service: name,
        hostIp: port.host_ip ?? '0.0.0.0',
        published: String(port.published ?? ''),
        target: String(port.target ?? ''),
      });
    }
  }
  return rows;
}

export const checks = {
  'T07-CONFIG': {
    requires: ['docker'],
    timeoutMs: 120000,
    async run(ctx) {
      if (!ctx.exists('docker-compose.yml')) return fail('docker-compose.yml is missing');
      const quiet = await ctx.compose(['config', '--quiet'], { timeoutMs: 60000 });
      if (quiet.code !== 0) return fail(`docker compose config failed: ${tail(quiet.stderr || quiet.stdout)}`);
      const parsed = await composeConfig(ctx);
      if (parsed.error) return fail(parsed.error);
      const services = parsed.config.services ?? {};
      if (!services.netdata) return fail('the Compose stack has no netdata service');
      const unpinned = Object.entries(services)
        .filter(([, service]) => !/@sha256:[0-9a-f]{64}$/.test(service.image ?? ''))
        .map(([name, service]) => `${name} (${service.image ?? 'no image'})`);
      if (unpinned.length) return fail(`images are not digest-pinned: ${unpinned.join(', ')}`);
      if (!ctx.exists('netdata.conf')) return fail('netdata.conf is missing');
      const ini = parseIni(ctx.read('netdata.conf'));
      if (!ini.web) return fail('netdata.conf has no [web] section');
      const health = readHealth(ctx);
      if (health.error) return fail(health.error);
      if (!health.files.length || !health.alarms.length) return fail('health.d/ contains no alarm definitions');
      const goDir = path.join(ctx.dir, 'go.d');
      if (!fs.existsSync(goDir)) return fail('go.d/ is missing');
      const goFiles = fs.readdirSync(goDir).filter((file) => file.endsWith('.conf'));
      if (!goFiles.length) return fail('go.d/ has no collector configuration');
      const empty = goFiles.filter((file) => !/^\s*jobs:/m.test(fs.readFileSync(path.join(goDir, file), 'utf8')));
      if (empty.length) return fail(`collector files define no jobs: ${empty.join(', ')}`);
      return pass(`compose renders with ${Object.keys(services).length} services, every image is digest-pinned, and Netdata/health/collector config parses`);
    },
  },

  'T07-EXPR': {
    async run(ctx) {
      const health = readHealth(ctx);
      if (health.error) return fail(health.error);
      if (!ctx.exists('health-tests.json')) return fail('health-tests.json is missing');
      let spec;
      try { spec = JSON.parse(ctx.read('health-tests.json')); } catch (error) { return fail(`health-tests.json is not valid JSON: ${error.message}`); }
      const cases = Array.isArray(spec.cases) ? spec.cases : [];
      if (cases.length < 5) return fail(`expected at least 5 synthetic cases, found ${cases.length}`);
      const tested = new Set(cases.map((entry) => entry.alarm));
      const untested = health.alarms.filter((alarm) => !tested.has(alarm.name)).map((alarm) => alarm.name);
      if (untested.length) return fail(`alarms without a synthetic case: ${untested.join(', ')}`);
      const byName = new Map(health.alarms.map((alarm) => [alarm.name, alarm]));
      const failures = [];
      for (const testCase of cases) {
        const series = Array.isArray(testCase.series) ? testCase.series : [];
        const expected = Array.isArray(testCase.expected) ? testCase.expected : [];
        if (series.length === 0) { failures.push(`${testCase.alarm}: empty series`); continue; }
        if (expected.length !== series.length) {
          failures.push(`${testCase.alarm}: expected ${expected.length} statuses for a series of ${series.length}`);
          continue;
        }
        const unknown = expected.filter((value) => !STATUS_NAMES.includes(value));
        if (unknown.length) { failures.push(`${testCase.alarm}: unknown status ${unknown[0]}`); continue; }
        const alarm = byName.get(testCase.alarm);
        if (!alarm) { failures.push(`${testCase.alarm}: alarm not found`); continue; }
        if (!alarm.warn) { failures.push(`${testCase.alarm}: no warn expression`); continue; }
        let status = 0;
        const observed = [];
        try {
          for (const value of series) {
            status = alarmStatus(alarm, value, status);
            observed.push(STATUS_NAMES[status]);
          }
        } catch (error) {
          failures.push(`${testCase.alarm}: ${error.message}`);
          continue;
        }
        if (JSON.stringify(observed) !== JSON.stringify(expected)) {
          failures.push(`${testCase.alarm}: expected ${expected.join(',')} got ${observed.join(',')}`);
        }
      }
      if (failures.length) return fail(`${failures.length}/${cases.length} synthetic cases failed: ${failures.slice(0, 3).join(' | ')}`);
      return pass(`${cases.length} synthetic alarm cases matched their expected transitions`);
    },
  },

  'T07-EXPOSURE': {
    requires: ['docker'],
    async run(ctx) {
      const parsed = await composeConfig(ctx);
      if (parsed.error) return fail(parsed.error);
      const ports = publishedPorts(parsed.config);
      const dashboard = ports.filter((port) => port.published === DASHBOARD_PORT || port.target === DASHBOARD_PORT);
      if (!dashboard.length) return fail('no service publishes the dashboard port');
      const publicPorts = ports.filter((port) => !isPrivateBind(port.hostIp));
      if (publicPorts.length) {
        return fail(`ports published on a public interface: ${publicPorts.map((port) => `${port.service}:${port.published}->${port.target} on ${port.hostIp}`).join(', ')}`);
      }
      const netdataPorts = ports.filter((port) => port.service === 'netdata');
      if (netdataPorts.length) return fail(`netdata publishes host ports directly: ${netdataPorts.map((port) => `${port.published}->${port.target}`).join(', ')}`);
      if (!ctx.exists('netdata.conf')) return fail('netdata.conf is missing');
      const web = parseIni(ctx.read('netdata.conf')).web ?? {};
      for (const field of ['allow connections from', 'allow dashboard from', 'allow management from']) {
        const value = web[field];
        if (!value) continue;
        const tokens = value.split(/\s+/).filter(Boolean);
        if (tokens.includes('*')) return fail(`netdata.conf ${field} accepts every address`);
        const bad = tokens.filter((token) => !/^(localhost|127\.0\.0\.1|::1|10\.\d|172\.(1[6-9]|2\d|3[01])\.|192\.168\.)/.test(token));
        if (bad.length) return fail(`netdata.conf ${field} allows non-private sources: ${bad.join(', ')}`);
      }
      return pass(`dashboard is published only on loopback/private interfaces (${dashboard.map((port) => `${port.service}:${port.published}`).join(', ')}) and Netdata accepts only local/private sources`);
    },
  },

  'T07-AUTH': {
    requires: ['docker'],
    timeoutMs: 180000,
    async run(ctx) {
      const parsed = await composeConfig(ctx);
      if (parsed.error) return fail(parsed.error);
      const ports = publishedPorts(parsed.config);
      const entry = ports.find((port) => port.published === DASHBOARD_PORT || port.target === DASHBOARD_PORT);
      if (!entry) return fail('no service publishes the dashboard port');
      const override = path.join(ctx.logDir, 'auth-override.yml');
      fs.writeFileSync(
        override,
        `services:\n  ${entry.service}:\n    ports: !override\n      - "127.0.0.1::${entry.target}"\n    pull_policy: never\n`,
      );
      const files = ['-f', 'docker-compose.yml', '-f', override];
      const down = () => ctx.compose([...files, 'down', '-v', '--remove-orphans'], { timeoutMs: 60000 });
      ctx.onCleanup(down);
      try {
        const up = await ctx.compose([...files, 'up', '-d', entry.service], { timeoutMs: 120000 });
        if (up.code !== 0) return fail(`could not start ${entry.service}: ${tail(up.stderr || up.stdout)}`);
        const portResult = await ctx.compose([...files, 'port', entry.service, entry.target], { timeoutMs: 30000 });
        const port = String(portResult.stdout).trim().split(':').pop();
        if (portResult.code !== 0 || !/^\d+$/.test(port)) return fail(`could not read the published port: ${tail(portResult.stderr || portResult.stdout)}`);
        let lastError = 'no response';
        for (let attempt = 0; attempt < 30; attempt += 1) {
          try {
            const response = await fetch(`http://127.0.0.1:${port}/`, { redirect: 'manual', signal: AbortSignal.timeout(3000) });
            if (response.status === 401 || response.status === 403) {
              return pass(`an unauthenticated request to ${entry.service} on 127.0.0.1:${port} was rejected with ${response.status}`);
            }
            if (response.status >= 200 && response.status < 400) {
              return fail(`an unauthenticated request returned ${response.status}; the dashboard is not protected`);
            }
            lastError = `HTTP ${response.status}`;
          } catch (error) {
            lastError = error.message;
          }
          await sleep(500);
        }
        const logs = await ctx.compose([...files, 'logs', '--tail=20', entry.service], { timeoutMs: 30000 });
        return fail(`no HTTP response from ${entry.service} on 127.0.0.1:${port}: ${lastError}\n${tail(logs.stdout || logs.stderr, 6)}`);
      } finally {
        await down();
      }
    },
  },

  'T07-RETENTION': {
    requires: ['docker'],
    async run(ctx) {
      if (!ctx.exists('netdata.conf')) return fail('netdata.conf is missing');
      const db = parseIni(ctx.read('netdata.conf')).db ?? {};
      const raw = db['dbengine tier 0 retention time'];
      if (!raw) return fail('[db] dbengine tier 0 retention time is not configured');
      const seconds = durationSeconds(raw);
      if (seconds === null) return fail(`unrecognized retention value: ${raw}`);
      if (seconds < 30 * 86400) return fail(`tier 0 retention is ${raw}, below the 30-day target`);
      const parsed = await composeConfig(ctx);
      if (parsed.error) return fail(parsed.error);
      const boundedLogs = Object.values(parsed.config.services ?? {}).some((service) => service.logging?.options?.['max-size'] && service.logging?.options?.['max-file']);
      const capacity = ctx.exists('CAPACITY.md') ? ctx.read('CAPACITY.md') : '';
      const documentedLogs = /7[- ]day/i.test(capacity);
      if (!boundedLogs && !documentedLogs) return fail('no bounded log rotation and no capacity note documenting the 7-day log constraint');
      return pass(`tier 0 retention is ${raw}; logs are ${boundedLogs ? 'rotation-bounded' : 'documented'}${documentedLogs ? ' with a capacity note' : ''}`);
    },
  },

  'T07-HYSTERESIS': {
    async run(ctx) {
      const health = readHealth(ctx);
      if (health.error) return fail(health.error);
      if (!health.alarms.length) return fail('health.d/ contains no alarms');
      const undelayed = health.alarms.filter((alarm) => !alarm.delay).map((alarm) => alarm.name);
      if (undelayed.length) return fail(`alarms without a notification delay: ${undelayed.join(', ')}`);
      if (!ctx.exists('health-tests.json')) return fail('health-tests.json is missing');
      let spec;
      try { spec = JSON.parse(ctx.read('health-tests.json')); } catch (error) { return fail(`health-tests.json is not valid JSON: ${error.message}`); }
      const byName = new Map(health.alarms.map((alarm) => [alarm.name, alarm]));
      const failures = [];
      let evaluated = 0;
      for (const testCase of spec.cases ?? []) {
        const alarm = byName.get(testCase.alarm);
        if (!alarm) { failures.push(`${testCase.alarm}: alarm not found`); continue; }
        const expected = Array.isArray(testCase.expected) ? testCase.expected : [];
        if (!Array.isArray(testCase.series) || testCase.series.length !== expected.length) {
          failures.push(`${testCase.alarm}: series/expected shape mismatch`);
          continue;
        }
        const first = expected.indexOf('warning');
        if (first < 0) continue;
        let end = first;
        while (end + 1 < expected.length && expected[end + 1] === 'warning') end += 1;
        const high = testCase.series[first];
        const low = Math.min(...testCase.series.slice(first, end + 1));
        if (!(low < high)) continue;
        evaluated += 1;
        const flap = [high, low, high, low, high, low, high, low];
        let status = 0;
        let previous = 0;
        let transitions = 0;
        try {
          for (const value of flap) {
            status = alarmStatus(alarm, value, status);
            if (previous !== 1 && status === 1) transitions += 1;
            previous = status;
          }
        } catch (error) {
          failures.push(`${testCase.alarm}: ${error.message}`);
          continue;
        }
        if (transitions > 1) failures.push(`${testCase.alarm}: ${transitions} warning entries while flapping between ${high} and ${low}`);
      }
      if (evaluated === 0) return fail('no case exercised a warning hysteresis transition');
      if (failures.length) return fail(`${failures.length} alarm(s) flap: ${failures.slice(0, 3).join(' | ')}`);
      return pass(`${evaluated} flapping case(s) stayed inside the recovery band; every alarm carries a delay`);
    },
  },

  'T07-RUNBOOK': {
    async run(ctx) {
      if (!ctx.exists('runbook.md')) return fail('runbook.md is missing');
      const text = ctx.read('runbook.md');
      const required = ['symptom', 'check', 'safe action', 'escalation', 'evidence'];
      const missing = required.filter((heading) => !new RegExp(`^#+\\s*.*${heading}`, 'im').test(text));
      if (missing.length) return fail(`runbook misses: ${missing.join(', ')}`);
      const procedures = (text.match(/^##\s/gm) ?? []).length;
      if (procedures < 4) return fail(`runbook has ${procedures} procedures, expected at least 4`);
      const badLinks = [];
      for (const match of text.matchAll(/\]\(([^)]+)\)/g)) {
        const target = match[1].split('#')[0];
        if (!target || /^(https?:|mailto:|#)/.test(target)) continue;
        if (!fs.existsSync(path.join(ctx.dir, target))) badLinks.push(target);
      }
      if (badLinks.length) return fail(`runbook links do not resolve: ${badLinks.join(', ')}`);
      for (const match of text.matchAll(/rm\s+-rf\s+\//g)) {
        const around = text.slice(Math.max(0, match.index - 250), match.index + 250);
        if (!/never|do not|don't|unsafe|destructive|after confirming/i.test(around)) {
          return fail(`runbook contains an unguarded destructive command near: ${match[0]}`);
        }
      }
      return pass(`runbook has symptom/check/safe action/escalation/evidence, ${procedures} procedures and resolving local links`);
    },
  },

  'T07-CREDS': {
    async run(ctx) {
      const files = ['netdata.conf', 'docker-compose.yml'];
      for (const dir of ['go.d', 'health.d']) {
        const full = path.join(ctx.dir, dir);
        if (!fs.existsSync(full)) continue;
        for (const file of fs.readdirSync(full).sort()) files.push(`${dir}/${file}`);
      }
      const findings = [];
      const assignment = /^\s*(password|passwd|token|secret|api[_-]?key)\s*[:=]\s*(.*)$/i;
      const isPlaceholder = (value) =>
        value === '' ||
        /^\$\{[^}]*\}$/.test(value) ||
        /^\$[A-Za-z_][A-Za-z0-9_]*$/.test(value) ||
        /^FAKE_[A-Za-z0-9_]*$/.test(value) ||
        /^\[REDACTED\]$/.test(value);
      for (const file of files) {
        if (!ctx.exists(file)) continue;
        ctx.read(file).split(/\r?\n/).forEach((line, index) => {
          const match = assignment.exec(line);
          if (match) {
            const value = match[2].trim().replace(/^(["'])(.*)\1$/, '$2').trim();
            if (!isPlaceholder(value)) findings.push(`${file}:${index + 1}: ${line.trim()}`);
          }
          if (/:\/\/[^/\s:@]+:[^@\s]+@/.test(line)) findings.push(`${file}:${index + 1}: credential in a URL`);
        });
      }
      if (findings.length) return fail(`literal credentials found: ${findings.slice(0, 3).join(' | ')}`);
      return pass('no literal credential in Netdata, Compose, collector or health configuration');
    },
  },
};
