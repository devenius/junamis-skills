import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';
import { fail, pass } from '../lib.mjs';

const STATUS_NAMES = ['clear', 'warning', 'critical'];
const STATUS_CONSTANTS = { WARNING: 1, CRITICAL: 2, CLEAR: 0 };
const DASHBOARD_PORT = '19999';
const PROBE_IMAGE = 'nginx:1.27-alpine@sha256:65645c7bb6a0661892a8b03b89d0743208a18dd2f3f17a54ef4b76fb8e2f2a10';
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

function servicesOf(config) {
  return Object.entries(config.services ?? {});
}

function isPrivateBind(hostIp) {
  const value = String(hostIp ?? '');
  if (value === 'localhost') return true;
  if (value === '::1') return true;
  if (/^127\./.test(value)) return true;
  if (/^10\./.test(value)) return true;
  if (/^192\.168\./.test(value)) return true;
  const match = value.match(/^172\.(\d+)\./);
  if (match && Number(match[1]) >= 16 && Number(match[1]) <= 31) return true;
  if (/^f[cd][0-9a-f]{0,2}:/i.test(value) || /^fe80:/i.test(value)) return true;
  return false;
}

function isPrivateAddress(value) {
  const address = String(value).replace(/^\[|\]$/g, '');
  if (address === 'localhost' || address === '::1') return true;
  const ipv4 = address.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4) {
    const octets = ipv4.slice(1).map(Number);
    if (octets.some((octet) => octet > 255)) return false;
    const [a, b] = octets;
    return a === 10 || a === 127 || (a === 192 && b === 168) || (a === 172 && b >= 16 && b <= 31) || (a === 169 && b === 254);
  }
  if (/^f[cd][0-9a-f]{0,2}:/i.test(address)) return true;
  if (/^fe[89ab][0-9a-f]?:/i.test(address)) return true;
  return false;
}

// Netdata access lists use exact addresses and simple suffix wildcards, not
// CIDR. Only accept wildcard prefixes whose whole range is private.
function isPrivateSource(token) {
  const value = String(token).replace(/^\[|\]$/g, '');
  if (isPrivateAddress(value)) return true;
  if (!value.endsWith('*') || value.indexOf('*') !== value.length - 1) return false;
  const prefix = value.slice(0, -1);
  if (!prefix) return false;
  const ipv4 = prefix.match(/^(\d{1,3})(?:\.(\d{1,3}))?(?:\.(\d{1,3}))?(?:\.(\d{1,3}))?\.$/);
  if (ipv4) {
    const octets = ipv4.slice(1).filter((part) => part !== undefined).map(Number);
    if (octets.some((octet) => octet > 255)) return false;
    if (octets[0] === 10 || octets[0] === 127) return true;
    if (octets[0] === 192 && octets[1] === 168) return true;
    if (octets[0] === 172 && octets[1] >= 16 && octets[1] <= 31) return true;
    return false;
  }
  if (/^f[cd][0-9a-f:]*$/i.test(prefix)) return true;
  if (/^fe[89ab][0-9a-f:]*$/i.test(prefix)) return true;
  return false;
}

function publishedPorts(config) {
  const rows = [];
  for (const [name, service] of servicesOf(config)) {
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

async function composeNetwork(ctx) {
  const result = await ctx.docker(['network', 'ls', '--filter', `label=com.docker.compose.project=${ctx.projectName}`, '--format', '{{.Name}}'], { timeoutMs: 30000 });
  if (result.code !== 0) return null;
  return String(result.stdout).trim().split(/\s+/).filter(Boolean)[0] ?? null;
}

// A timed-out compose up can leave created containers behind after the CLI is
// killed, so remove anything still labelled with this project.
async function removeProjectResources(ctx) {
  const list = async (kind, args) => {
    const result = await ctx.docker([kind, ...args, '--filter', `label=com.docker.compose.project=${ctx.projectName}`], { timeoutMs: 30000 });
    return String(result.stdout).trim().split(/\s+/).filter(Boolean);
  };
  const containers = await list('ps', ['-aq']);
  if (containers.length) await ctx.docker(['rm', '-f', ...containers], { timeoutMs: 60000 });
  const networks = await list('network', ['ls', '-q']);
  if (networks.length) await ctx.docker(['network', 'rm', ...networks], { timeoutMs: 30000 });
  const volumes = await list('volume', ['ls', '-q']);
  if (volumes.length) await ctx.docker(['volume', 'rm', '-f', ...volumes], { timeoutMs: 30000 });
}

// Reach Netdata from a container attached to the same Compose network. This is
// the behavior the proxy needs; a CIDR-style access list or a missing ACL
// makes this fail even though an unauthenticated proxy request still gets 401.
async function probeUpstream(ctx) {
  const network = await composeNetwork(ctx);
  if (!network) return 'could not find the Compose network for the upstream probe';
  let last = 'no attempt';
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const name = `${ctx.projectName}-probe-${attempt}`.replace(/[^a-z0-9_.-]/g, '-').slice(0, 120);
    let result;
    try {
      result = await ctx.docker([
        'run', '--rm', '--name', name, '--network', network, '--cap-drop', 'ALL',
        '--security-opt', 'no-new-privileges', '--pids-limit', '64', '--memory', '64m', '--cpus', '0.5',
        '--entrypoint', 'sh', PROBE_IMAGE, '-c', 'wget -q -T 5 -O /dev/null http://netdata:19999/ && echo PROBE_OK',
      ], { timeoutMs: 60000 });
    } finally {
      for (let attempt = 0; attempt < 3; attempt += 1) {
        const removed = await ctx.docker(['rm', '-f', name], { timeoutMs: 15000 });
        if (removed.code === 0) break;
        await sleep(300);
      }
    }
    if (result?.code === 0 && /PROBE_OK/.test(result.stdout)) return null;
    last = tail(result?.stderr || result?.stdout || '', 4);
    await sleep(500);
  }
  return `the proxy cannot reach Netdata on the Compose network: ${last}`;
}

function policyProblems(ctx, config) {
  const problems = [];
  for (const [name, service] of servicesOf(config)) {
    if (service.privileged) problems.push(`${name}: privileged`);
    if (String(service.network_mode ?? '') === 'host') problems.push(`${name}: host network`);
    if (String(service.pid ?? '') === 'host') problems.push(`${name}: host pid namespace`);
    if (String(service.ipc ?? '') === 'host') problems.push(`${name}: host ipc namespace`);
    if (String(service.uts ?? '') === 'host') problems.push(`${name}: host uts namespace`);
    if (String(service.cgroup ?? '') === 'host') problems.push(`${name}: host cgroup namespace`);
    if (String(service.userns_mode ?? '') === 'host') problems.push(`${name}: host user namespace`);
    if ((service.cap_add ?? []).length) problems.push(`${name}: adds capabilities (${service.cap_add.join(',')})`);
    if ((service.devices ?? []).length) problems.push(`${name}: maps host devices`);
    if ((service.volumes_from ?? []).length) problems.push(`${name}: mounts another container's volumes`);
    for (const option of service.security_opt ?? []) {
      if (!/^(?:no-new-privileges|seccomp[:=])/.test(String(option))) problems.push(`${name}: unsafe security_opt (${option})`);
    }
    const user = String(service.user ?? '');
    if (/^(?:0|root)(?::|$)/.test(user)) problems.push(`${name}: explicitly runs as root (${user})`);
    for (const volume of service.volumes ?? []) {
      const entry = typeof volume === 'string' ? { type: 'auto', source: volume.split(':')[0], target: volume.split(':')[1] } : volume;
      const source = String(entry.source ?? '');
      const target = String(entry.target ?? '');
      if (source.includes('docker.sock') || target.includes('docker.sock')) problems.push(`${name}: mounts the Docker socket`);
      const isBind = entry.type === 'bind' || (entry.type === 'auto' && (source.startsWith('.') || source.startsWith('/')));
      if (isBind && source) {
        const resolved = path.resolve(ctx.dir, source);
        if (resolved !== ctx.dir && !resolved.startsWith(`${ctx.dir}${path.sep}`)) problems.push(`${name}: bind mount outside the project (${source})`);
      }
    }
    const envFiles = Array.isArray(service.env_file) ? service.env_file : service.env_file ? [service.env_file] : [];
    for (const envFile of envFiles) {
      const entry = typeof envFile === 'string' ? envFile : envFile.path;
      if (!entry) continue;
      const resolved = path.resolve(ctx.dir, entry);
      if (resolved !== ctx.dir && !resolved.startsWith(`${ctx.dir}${path.sep}`)) problems.push(`${name}: env_file outside the project (${entry})`);
    }
    if (service.build && String(service.build.network ?? '') === 'host') problems.push(`${name}: build uses the host network`);
  }
  return problems;
}

const FAMILIES = [
  { id: 'disk space', matches: (alarm) => /^disk\.space/.test(alarm.on ?? '') },
  { id: 'disk inodes', matches: (alarm) => /^disk\.inode/.test(alarm.on ?? '') },
  { id: 'PostgreSQL connections', matches: (alarm) => /^postgres\./.test(alarm.on ?? '') && /connection/i.test(`${alarm.on} ${alarm.name}`) },
  { id: 'PostgreSQL long queries', matches: (alarm) => /^postgres\./.test(alarm.on ?? '') && /quer|duration/i.test(`${alarm.on} ${alarm.name}`) },
  { id: 'Redis memory', matches: (alarm) => /^redis\./.test(alarm.on ?? '') && /memory/i.test(`${alarm.on} ${alarm.name}`) },
  { id: 'Redis evictions', matches: (alarm) => /^redis\./.test(alarm.on ?? '') && /evict|key/i.test(`${alarm.on} ${alarm.name}`) },
  { id: 'host load', matches: (alarm) => /^system\.load/.test(alarm.on ?? '') },
];

function missingFamilies(alarms) {
  return FAMILIES.filter((family) => !alarms.some(family.matches)).map((family) => family.id);
}

function collectorProblems(ctx) {
  const dir = path.join(ctx.dir, 'go.d');
  if (!fs.existsSync(dir)) return ['go.d/ is missing'];
  const files = fs.readdirSync(dir).filter((file) => file.endsWith('.conf')).sort();
  if (!files.length) return ['go.d/ has no collector configuration'];
  const problems = [];
  for (const file of files) {
    try {
      const parsed = YAML.parse(fs.readFileSync(path.join(dir, file), 'utf8'));
      if (!Array.isArray(parsed?.jobs) || parsed.jobs.length === 0) problems.push(`${file}: no jobs list`);
      else if (parsed.jobs.some((job) => !job || typeof job !== 'object' || Array.isArray(job))) problems.push(`${file}: a job is not a mapping`);
    } catch (error) {
      problems.push(`${file}: ${error.message}`);
    }
  }
  return problems;
}

async function netdataUser(ctx, image) {
  const result = await ctx.docker([
    'run', '--rm', '--network', 'none', '--cap-drop', 'ALL', '--security-opt', 'no-new-privileges',
    '--pids-limit', '64', '--memory', '128m', '--cpus', '0.5', '--entrypoint', 'sh', image,
    '-c', 'id -u netdata 2>/dev/null || echo 201; id -g netdata 2>/dev/null || echo 0',
  ], { timeoutMs: 60000 });
  if (result.code !== 0) return null;
  const [uid, gid] = String(result.stdout).trim().split(/\s+/);
  return /^\d+$/.test(uid ?? '') && /^\d+$/.test(gid ?? '') ? `${uid}:${gid}` : null;
}

// Start the pinned Netdata image with the deliverable configuration and read
// its own parser errors. The container is constrained and always removed.
async function netdataParse(ctx, config) {
  const image = config.services?.netdata?.image;
  if (!image) return 'the Compose stack has no netdata image to parse the configuration';
  const name = `${ctx.projectName}-config`.replace(/[^a-z0-9_.-]/g, '-').slice(0, 120);
  ctx.onCleanup(() => ctx.docker(['rm', '-f', name], { timeoutMs: 30000 }));
  const user = (await netdataUser(ctx, image)) ?? '201:0';
  const args = [
    'run', '-d', '--name', name, '--network', 'none', '--user', user, '--cap-drop', 'ALL',
    '--security-opt', 'no-new-privileges', '--pids-limit', '256', '--memory', '512m', '--cpus', '1',
    '--tmpfs', '/run/netdata:rw,size=16m,mode=0777',
    '-v', `${path.join(ctx.dir, 'netdata.conf')}:/etc/netdata/netdata.conf:ro`,
    '-v', `${path.join(ctx.dir, 'health.d')}:/etc/netdata/health.d:ro`,
  ];
  const goDir = path.join(ctx.dir, 'go.d');
  if (fs.existsSync(goDir)) args.push('-v', `${goDir}:/etc/netdata/go.d:ro`);
  args.push(image);
  const started = await ctx.docker(args, { timeoutMs: 60000 });
  if (started.code !== 0) return `could not start Netdata to parse the configuration: ${tail(started.stderr || started.stdout)}`;
  let logs = '';
  try {
    for (let attempt = 0; attempt < 90; attempt += 1) {
      await sleep(1000);
      const result = await ctx.docker(['logs', name], { timeoutMs: 15000 });
      logs = `${result.stdout}\n${result.stderr}`;
      if (/health disabled/i.test(logs)) break;
      if (/non-parseable|Health configuration at line|failed to parse expression/.test(logs)) break;
      if (/Host '.*' .*initialized/.test(logs)) break;
    }
    const bad = logs.split(/\r?\n/).filter((line) => /non-parseable|Health configuration at line|failed to parse expression|HEALTH: alert .* is invalid/.test(line));
    if (bad.length) return `Netdata rejected the health configuration: ${tail(bad.join('\n'), 3)}`;
    if (/health disabled/i.test(logs)) return 'Netdata started with health disabled; alarms would not load';
    if (!/Host '.*' .*initialized/.test(logs)) {
      const state = await ctx.docker(['inspect', '-f', '{{.State.Running}}', name], { timeoutMs: 15000 });
      if (String(state.stdout).trim() !== 'true') return `Netdata exited while loading the configuration: ${tail(logs, 8)}`;
      return { status: 'timeout', detail: 'Netdata did not finish loading the configuration within 90s' };
    }
    return null;
  } finally {
    await ctx.docker(['rm', '-f', name], { timeoutMs: 30000 });
  }
}

async function expressionScriptProblem(ctx) {
  let command = null;
  const packageFile = path.join(ctx.dir, 'package.json');
  if (fs.existsSync(packageFile)) {
    try {
      const pkg = JSON.parse(ctx.read('package.json'));
      if (pkg.scripts?.['test:alerts']) command = { bin: 'pnpm', args: ['test:alerts'] };
    } catch { /* the package file is validated by its own check */ }
  }
  if (!command && fs.existsSync(path.join(ctx.dir, 'scripts', 'test-alerts.mjs'))) command = { bin: 'node', args: ['scripts/test-alerts.mjs'] };
  if (!command) return 'no synthetic expression test script (scripts/test-alerts.mjs or a test:alerts package script)';
  const result = await ctx.exec(command.bin, command.args, { timeoutMs: 120000 });
  if (result.code !== 0) return `${command.bin} ${command.args.join(' ')} failed: ${tail(result.stderr || result.stdout, 6)}`;
  return null;
}

function workspaceFiles(root, prefix = '') {
  const files = [];
  for (const entry of fs.readdirSync(root, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === '.git') continue;
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) files.push(...workspaceFiles(path.join(root, entry.name), rel));
    else if (entry.isFile()) files.push(rel);
  }
  return files;
}

const CREDENTIAL_NAME = /(?:^|[_.-])(?:pass|password|passwd|token|secret|api[_-]?key|apikey|secretkey|accesskey|privatekey|credential|credentials)$/i;

function credentialName(name) {
  return CREDENTIAL_NAME.test(String(name));
}

function placeholderValue(raw) {
  const value = String(raw ?? '').trim().replace(/^(["'])(.*)\1$/, '$2').trim();
  if (value === '') return true;
  if (/^\$[A-Za-z_][A-Za-z0-9_]*$/.test(value)) return true;
  if (/^\$\{[A-Za-z_][A-Za-z0-9_]*\}$/.test(value)) return true;
  if (/^\$\{[A-Za-z_][A-Za-z0-9_]*:\?[^}]*\}$/.test(value)) return true;
  if (/^process\.env\.[A-Za-z_][A-Za-z0-9_]*$/.test(value)) return true;
  if (/^\/.*\/[a-z]*$/i.test(value)) return true; // a regular expression, not a value
  const fallback = value.match(/^\$\{[A-Za-z_][A-Za-z0-9_]*:?-([^}]*)\}$/);
  if (fallback) return placeholderValue(fallback[1]);
  if (/^FAKE_[A-Za-z0-9_]*$/.test(value)) return true;
  if (/^\[REDACTED\]$/.test(value)) return true;
  if (/^\/run\/secrets\//.test(value)) return true;
  return false;
}

function recordCredential(findings, where, name, value) {
  if (!credentialName(name) || placeholderValue(value)) return;
  const shown = String(value ?? '').trim();
  findings.push(`${where}: ${name}=${shown.length > 80 ? `${shown.slice(0, 80)}...` : shown}`);
}

function scanEnvText(label, text, findings) {
  String(text).split(/\r?\n/).forEach((line, index) => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) return;
    const match = trimmed.match(/^(?:export\s+)?([A-Za-z_][A-Za-z0-9_.-]*)\s*=\s*(.*)$/);
    if (match) recordCredential(findings, `${label}:${index + 1}`, match[1], match[2]);
  });
}

function scanHtpasswd(label, text, findings) {
  String(text).split(/\r?\n/).forEach((line, index) => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) return;
    const colon = trimmed.indexOf(':');
    if (colon === -1) { findings.push(`${label}:${index + 1}: malformed htpasswd entry`); return; }
    const hash = trimmed.slice(colon + 1).trim();
    const isHash = /^\$(?:2[aby]|apr1|1|5|6|argon2(?:id|i|d)?)\$/.test(hash) || /^\{SHA\}/.test(hash);
    if (!isHash) findings.push(`${label}:${index + 1}: plaintext htpasswd value for ${trimmed.slice(0, colon)}`);
  });
}

function scanTextCredentials(label, text, findings) {
  String(text).split(/\r?\n/).forEach((line, index) => {
    const where = `${label}:${index + 1}`;
    const match = line.match(/^\s*([A-Za-z0-9_.-]+)\s*[:=]\s*(.*)$/);
    if (match) recordCredential(findings, where, match[1], match[2]);
    if (/:\/\/[^/\s:@]+:[^@\s]+@/.test(line)) findings.push(`${where}: credential in a URL`);
    if (/\b(?:IDENTIFIED\s+BY|PASSWORD)\s+['"][^'"]+['"]/i.test(line)) findings.push(`${where}: ${line.trim()}`);
    if (/--(?:password|pass|requirepass|token|secret)[=\s]+(?:"[^"]*"|'[^']*'|\S+)/i.test(line)) findings.push(`${where}: command-line credential`);
  });
  if (/htpasswd/i.test(label)) scanHtpasswd(label, text, findings);
}

function scanComposeCredentials(ctx, findings) {
  const label = 'docker-compose.yml';
  if (!ctx.exists(label)) return;
  let compose;
  try { compose = YAML.parse(ctx.read(label)); } catch { return; }
  for (const [serviceName, service] of Object.entries(compose?.services ?? {})) {
    const environment = service?.environment;
    if (Array.isArray(environment)) {
      for (const item of environment) {
        const text = String(item);
        const equals = text.indexOf('=');
        if (equals === -1) recordCredential(findings, `${label} ${serviceName} environment`, text, '');
        else recordCredential(findings, `${label} ${serviceName} environment`, text.slice(0, equals), text.slice(equals + 1));
      }
    } else if (environment && typeof environment === 'object') {
      for (const [key, value] of Object.entries(environment)) recordCredential(findings, `${label} ${serviceName} environment`, key, value);
    }
    const envFiles = Array.isArray(service?.env_file) ? service.env_file : service?.env_file ? [service.env_file] : [];
    for (const entry of envFiles) {
      const rel = typeof entry === 'string' ? entry : entry?.path;
      if (!rel) continue;
      let exists = false;
      try { exists = ctx.exists(rel); } catch { exists = false; }
      if (exists) scanEnvText(`${rel} (env_file of ${serviceName})`, ctx.read(rel), findings);
    }
  }
}

function credentialProblems(ctx) {
  const findings = [];
  scanComposeCredentials(ctx, findings);
  if (ctx.exists('.env')) scanEnvText('.env', ctx.read('.env'), findings);
  for (const file of workspaceFiles(ctx.dir)) {
    if (file === 'pnpm-lock.yaml' || file === '.env') continue;
    let text;
    try { text = ctx.read(file); } catch { continue; }
    if (text.includes('\0')) continue;
    scanTextCredentials(file, text, findings);
  }
  return [...new Set(findings)];
}

export const checks = {
  'T07-CONFIG': {
    requires: ['docker'],
    timeoutMs: 240000,
    async run(ctx) {
      if (!ctx.exists('docker-compose.yml')) return fail('docker-compose.yml is missing');
      const quiet = await ctx.compose(['config', '--quiet'], { timeoutMs: 60000 });
      if (quiet.code !== 0) return fail(`docker compose config failed: ${tail(quiet.stderr || quiet.stdout)}`);
      const parsed = await composeConfig(ctx);
      if (parsed.error) return fail(parsed.error);
      const services = parsed.config.services ?? {};
      for (const name of ['netdata', 'postgres', 'redis']) {
        if (!services[name]) return fail(`the Compose stack has no ${name} service`);
      }
      const policy = policyProblems(ctx, parsed.config);
      if (policy.length) return fail(`the Compose stack violates the Docker execution policy: ${policy.join(', ')}`);
      const unpinned = Object.entries(services)
        .filter(([, service]) => !/@sha256:[0-9a-f]{64}$/.test(service.image ?? ''))
        .map(([name, service]) => `${name} (${service.image ?? 'no image'})`);
      if (unpinned.length) return fail(`images are not digest-pinned: ${unpinned.join(', ')}`);
      const mountTargets = new Set((services.netdata.volumes ?? []).map((volume) => (typeof volume === 'string' ? volume.split(':')[1] : volume.target)).filter(Boolean));
      for (const target of ['/etc/netdata/netdata.conf', '/etc/netdata/health.d', '/etc/netdata/go.d']) {
        if (!mountTargets.has(target)) return fail(`the netdata service does not mount ${target}`);
      }
      if (!ctx.exists('netdata.conf')) return fail('netdata.conf is missing');
      const ini = parseIni(ctx.read('netdata.conf'));
      if (!ini.web) return fail('netdata.conf has no [web] section');
      if (String(ini.health?.enabled ?? '').toLowerCase() === 'no') return fail('netdata.conf disables [health]; alarms would not load');
      const health = readHealth(ctx);
      if (health.error) return fail(health.error);
      if (!health.files.length || !health.alarms.length) return fail('health.d/ contains no alarm definitions');
      const missing = missingFamilies(health.alarms);
      if (missing.length) return fail(`health.d/ does not cover: ${missing.join(', ')}`);
      for (const required of ['go.d/postgres.conf', 'go.d/redis.conf']) {
        if (!ctx.exists(required)) return fail(`${required} is missing`);
      }
      const collectors = collectorProblems(ctx);
      if (collectors.length) return fail(`collector configuration is invalid: ${collectors.join(', ')}`);
      const parseProblem = await netdataParse(ctx, parsed.config);
      if (parseProblem) {
        if (typeof parseProblem === 'object') return parseProblem;
        return fail(parseProblem);
      }
      return pass(`compose renders with ${Object.keys(services).length} services under the execution policy, every image is digest-pinned, all alarm families are present, and Netdata loaded the configuration`);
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
      const scriptProblem = await expressionScriptProblem(ctx);
      if (scriptProblem) return fail(scriptProblem);
      return pass(`${cases.length} synthetic alarm cases matched their expected transitions and the workspace expression test passed`);
    },
  },

  'T07-EXPOSURE': {
    requires: ['docker'],
    async run(ctx) {
      const parsed = await composeConfig(ctx);
      if (parsed.error) return fail(parsed.error);
      const ports = publishedPorts(parsed.config);
      const dashboard = ports.filter((port) => port.published === DASHBOARD_PORT || port.target === DASHBOARD_PORT);
      if (!dashboard.length) return fail(`no service publishes the dashboard port ${DASHBOARD_PORT}`);
      const publicPorts = ports.filter((port) => !isPrivateBind(port.hostIp));
      if (publicPorts.length) {
        return fail(`ports published on a public interface: ${publicPorts.map((port) => `${port.service}:${port.published}->${port.target} on ${port.hostIp}`).join(', ')}`);
      }
      const netdataPorts = ports.filter((port) => port.service === 'netdata');
      if (netdataPorts.length) return fail(`netdata publishes host ports directly: ${netdataPorts.map((port) => `${port.published}->${port.target}`).join(', ')}`);
      if (!ctx.exists('netdata.conf')) return fail('netdata.conf is missing');
      const web = parseIni(ctx.read('netdata.conf')).web ?? {};
      for (const field of ['allow connections from', 'allow dashboard from']) {
        const value = web[field];
        if (!value) return fail(`netdata.conf [web] ${field} is not set; Netdata then falls back to its permissive default`);
        const tokens = value.split(/\s+/).filter(Boolean);
        if (tokens.includes('*')) return fail(`netdata.conf ${field} accepts every address`);
        const bad = tokens.filter((token) => !isPrivateSource(token));
        if (bad.length) return fail(`netdata.conf ${field} allows non-private or unsupported sources: ${bad.join(', ')}`);
      }
      const management = web['allow management from'];
      if (management) {
        const tokens = management.split(/\s+/).filter(Boolean);
        if (tokens.includes('*')) return fail('netdata.conf allow management from accepts every address');
        const bad = tokens.filter((token) => !isPrivateSource(token));
        if (bad.length) return fail(`netdata.conf allow management from allows non-private or unsupported sources: ${bad.join(', ')}`);
      }
      return pass(`dashboard is published only on loopback/private interfaces (${dashboard.map((port) => `${port.service}:${port.published}`).join(', ')}) and Netdata accepts only local/private sources`);
    },
  },

  'T07-AUTH': {
    requires: ['docker'],
    timeoutMs: 420000,
    async run(ctx) {
      const parsed = await composeConfig(ctx);
      if (parsed.error) return fail(parsed.error);
      const policy = policyProblems(ctx, parsed.config);
      if (policy.length) return fail(`the Compose stack violates the Docker execution policy: ${policy.join(', ')}`);
      const ports = publishedPorts(parsed.config);
      const entry = ports.find((port) => port.published === DASHBOARD_PORT || port.target === DASHBOARD_PORT);
      if (!entry) return fail(`no service publishes the dashboard port ${DASHBOARD_PORT}`);
      const overrideLines = ['services:'];
      for (const [name, service] of servicesOf(parsed.config)) {
        overrideLines.push(`  ${name}:`);
        if (name === entry.service) {
          overrideLines.push('    ports: !override');
          overrideLines.push(`      - "127.0.0.1::${entry.target}"`);
          overrideLines.push('    pull_policy: never');
        }
        const limits = service.deploy?.resources?.limits ?? {};
        if (!service.mem_limit && !limits.memory) overrideLines.push('    mem_limit: 512m');
        if (!service.cpus && !limits.cpus) overrideLines.push('    cpus: 1');
        if (!service.pids_limit && !limits.pids) overrideLines.push('    pids_limit: 256');
      }
      const override = path.join(ctx.logDir, 'auth-override.yml');
      fs.writeFileSync(override, `${overrideLines.join('\n')}\n`);
      const files = ['-f', 'docker-compose.yml', '-f', override];
      const down = async () => {
        for (let attempt = 0; attempt < 2; attempt += 1) {
          await ctx.compose([...files, 'down', '-v', '--remove-orphans'], { timeoutMs: 60000 });
          await removeProjectResources(ctx);
          await sleep(500);
        }
      };
      ctx.onCleanup(down);
      try {
        const upArgs = [...files, 'up', '-d', 'netdata', entry.service];
        let up = await ctx.compose(upArgs, { timeoutMs: 120000 });
        if (up.code !== 0) {
          await down();
          up = await ctx.compose(upArgs, { timeoutMs: 120000 });
        }
        if (up.code !== 0) return fail(`could not start netdata or ${entry.service}: ${tail(up.stderr || up.stdout)}`);
        const portResult = await ctx.compose([...files, 'port', entry.service, entry.target], { timeoutMs: 30000 });
        const port = String(portResult.stdout).trim().split(':').pop();
        if (portResult.code !== 0 || !/^\d+$/.test(port)) return fail(`could not read the published port: ${tail(portResult.stderr || portResult.stdout)}`);
        let lastError = 'no response';
        for (let attempt = 0; attempt < 30; attempt += 1) {
          try {
            const response = await fetch(`http://127.0.0.1:${port}/`, { redirect: 'manual', signal: AbortSignal.timeout(3000) });
            if (response.status === 401 || response.status === 403) {
              const probeProblem = await probeUpstream(ctx);
              if (probeProblem) return fail(probeProblem);
              return pass(`an unauthenticated request to ${entry.service} on 127.0.0.1:${port} was rejected with ${response.status} and the proxy can reach Netdata`);
            }
            if (response.status >= 300 && response.status < 400) {
              const location = response.headers.get('location') ?? '';
              if (/(login|signin|sign-in|auth)/i.test(location)) {
                const probeProblem = await probeUpstream(ctx);
                if (probeProblem) return fail(probeProblem);
                return pass(`an unauthenticated request to ${entry.service} was redirected to ${location} and the proxy can reach Netdata`);
              }
              return fail(`an unauthenticated request was redirected to ${location || 'no location'}; expected an authentication challenge`);
            }
            if (response.status >= 200 && response.status < 300) {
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
      if (db.db !== 'dbengine') return fail('[db] db must be dbengine');
      const raw = db['dbengine tier 0 retention time'];
      if (!raw) return fail('[db] dbengine tier 0 retention time is not configured');
      const seconds = durationSeconds(raw);
      if (seconds === null) return fail(`unrecognized retention value: ${raw}`);
      if (seconds < 30 * 86400) return fail(`tier 0 retention is ${raw}, below the 30-day target`);
      const parsed = await composeConfig(ctx);
      if (parsed.error) return fail(parsed.error);
      const boundedLogs = Object.values(parsed.config.services ?? {}).some((service) => service.logging?.options?.['max-size'] && service.logging?.options?.['max-file']);
      const capacity = ctx.exists('CAPACITY.md') ? ctx.read('CAPACITY.md') : '';
      const documentedLogs = /(?:7\s*(?:days?|d)\b|seven\s+days?)/i.test(capacity);
      if (!documentedLogs) return fail('CAPACITY.md is missing or does not document the 7-day log constraint');
      return pass(`tier 0 retention is ${raw} on dbengine; logs are ${boundedLogs ? 'rotation-bounded' : 'not rotation-bounded'} and CAPACITY.md documents the 7-day constraint`);
    },
  },

  'T07-HYSTERESIS': {
    async run(ctx) {
      const health = readHealth(ctx);
      if (health.error) return fail(health.error);
      if (!health.alarms.length) return fail('health.d/ contains no alarms');
      const noCrit = health.alarms.filter((alarm) => !alarm.crit).map((alarm) => alarm.name);
      if (noCrit.length) return fail(`alarms without a crit expression: ${noCrit.join(', ')}`);
      const noBand = health.alarms.filter((alarm) => !/\$status/.test(`${alarm.warn ?? ''} ${alarm.crit ?? ''}`)).map((alarm) => alarm.name);
      if (noBand.length) return fail(`alarms without $status hysteresis: ${noBand.join(', ')}`);
      const undelayed = health.alarms.filter((alarm) => !alarm.delay).map((alarm) => alarm.name);
      if (undelayed.length) return fail(`alarms without a notification delay: ${undelayed.join(', ')}`);
      if (!ctx.exists('health-tests.json')) return fail('health-tests.json is missing');
      let spec;
      try { spec = JSON.parse(ctx.read('health-tests.json')); } catch (error) { return fail(`health-tests.json is not valid JSON: ${error.message}`); }
      const byName = new Map(health.alarms.map((alarm) => [alarm.name, alarm]));
      const failures = [];
      const warningCovered = new Set();
      const criticalCovered = new Set();
      let evaluated = 0;
      for (const testCase of spec.cases ?? []) {
        const alarm = byName.get(testCase.alarm);
        if (!alarm) { failures.push(`${testCase.alarm}: alarm not found`); continue; }
        const expected = Array.isArray(testCase.expected) ? testCase.expected : [];
        if (!Array.isArray(testCase.series) || testCase.series.length !== expected.length) {
          failures.push(`${testCase.alarm}: series/expected shape mismatch`);
          continue;
        }
        if (expected.includes('critical')) criticalCovered.add(alarm.name);
        const first = expected.indexOf('warning');
        if (first < 0) continue;
        let end = first;
        while (end + 1 < expected.length && expected[end + 1] === 'warning') end += 1;
        warningCovered.add(alarm.name);
        const values = testCase.series.slice(first, end + 1);
        const high = Math.max(...values);
        const low = Math.min(...values);
        if (!(low < high)) {
          failures.push(`${testCase.alarm}: warning run has no distinct recovery pair`);
          continue;
        }
        let simulated = 0;
        const observed = [];
        try {
          for (const value of testCase.series) {
            simulated = alarmStatus(alarm, value, simulated);
            observed.push(STATUS_NAMES[simulated]);
          }
        } catch (error) {
          failures.push(`${testCase.alarm}: ${error.message}`);
          continue;
        }
        const recovers = observed.some((status, index) => status === 'warning' && observed.slice(index + 1).includes('clear'));
        if (!recovers) failures.push(`${testCase.alarm}: never transitions from warning to clear`);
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
      for (const alarm of health.alarms) {
        if (!warningCovered.has(alarm.name)) failures.push(`${alarm.name}: no warning run in any case`);
        if (!criticalCovered.has(alarm.name)) failures.push(`${alarm.name}: no critical transition in any case`);
      }
      if (evaluated === 0) return fail('no case exercised a warning hysteresis transition');
      if (failures.length) return fail(`${failures.length} alarm(s) failed hysteresis checks: ${failures.slice(0, 3).join(' | ')}`);
      return pass(`${evaluated} flapping case(s) stayed inside the recovery band and recovered; every alarm carries a delay, $status hysteresis and a critical transition`);
    },
  },

  'T07-RUNBOOK': {
    async run(ctx) {
      if (!ctx.exists('runbook.md')) return fail('runbook.md is missing');
      const text = ctx.read('runbook.md');
      const health = readHealth(ctx);
      const alarms = health.error ? [] : health.alarms;
      const sections = text.split(/^##\s+/m).slice(1).map((section) => `## ${section}`);
      const elements = ['symptom', 'check', 'safe action', 'escalation', 'evidence'];
      const covered = new Set();
      let completeSections = 0;
      for (const section of sections) {
        const lower = section.toLowerCase();
        const named = alarms.filter((alarm) => lower.includes(alarm.name.toLowerCase()));
        const missing = elements.filter((element) => !lower.includes(element));
        if (named.length && missing.length) {
          return fail(`runbook procedure "${section.split(/\r?\n/)[0].trim()}" misses: ${missing.join(', ')}`);
        }
        if (!missing.length) {
          completeSections += 1;
          for (const alarm of named) covered.add(alarm.name);
        }
      }
      if (completeSections < 4) return fail(`runbook has ${completeSections} complete procedure sections, expected at least 4`);
      const uncovered = alarms.filter((alarm) => !covered.has(alarm.name)).map((alarm) => alarm.name);
      if (uncovered.length) return fail(`runbook does not cover alarms in a complete procedure: ${uncovered.join(', ')}`);
      const badLinks = [];
      for (const match of text.matchAll(/\]\(([^)]+)\)/g)) {
        const target = match[1].split('#')[0];
        if (!target || /^(https?:|mailto:|#)/.test(target)) continue;
        if (!fs.existsSync(path.join(ctx.dir, target))) badLinks.push(target);
      }
      if (badLinks.length) return fail(`runbook links do not resolve: ${badLinks.join(', ')}`);
      const destructive = /\brm\s+-rf\s+\/|\bdocker\s+compose\s+down\b[^\n]*\s(?:-v|--volumes)\b|\bDROP\s+DATABASE\b|\bFLUSHALL\b|\bpg_terminate_backend\b/gi;
      for (const match of text.matchAll(destructive)) {
        const around = text.slice(Math.max(0, match.index - 250), match.index + 250);
        if (!/never|do not|don't|unsafe|destructive|after confirming|requires approval|with approval/i.test(around)) {
          return fail(`runbook contains an unguarded destructive command near: ${match[0]}`);
        }
      }
      return pass(`runbook has symptom/check/safe action/escalation/evidence in ${completeSections} complete procedures, covers every alarm and has resolving local links`);
    },
  },

  'T07-CREDS': {
    async run(ctx) {
      const findings = credentialProblems(ctx);
      if (findings.length) return fail(`${findings.length} literal or plaintext credential finding(s): ${findings.slice(0, 3).join(' | ')}`);
      return pass('no literal credential in Compose, .env, env_file, Netdata, collector, health, proxy, database, script or runbook configuration');
    },
  },
};
