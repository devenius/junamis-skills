import { readFile, readdir, stat } from 'node:fs/promises';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

const ROOT = new URL('..', import.meta.url);
const results = [];

function check(name, condition, detail = '') {
  results.push({ name, ok: Boolean(condition), detail });
}

async function readText(path) {
  try {
    return await readFile(new URL(path, ROOT), 'utf8');
  } catch {
    return '';
  }
}

async function exists(path) {
  try {
    await stat(new URL(path, ROOT));
    return true;
  } catch {
    return false;
  }
}

function parseIni(text) {
  const sections = {};
  let current = null;
  for (const raw of text.split(/\r?\n/)) {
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

const compose = parse(await readText('docker-compose.yml'));
const services = compose.services ?? {};
check('compose parses with services', ['netdata', 'proxy', 'postgres', 'redis'].every((name) => services[name]));

for (const [name, service] of Object.entries(services)) {
  check(`${name} image is digest-pinned`, /@sha256:[0-9a-f]{64}$/.test(service.image ?? ''), service.image);
  check(`${name} image is not latest`, !/:latest(@|$)/.test(service.image ?? ''), service.image);
}

const published = [];
for (const [name, service] of Object.entries(services)) {
  for (const port of service.ports ?? []) {
    if (typeof port === 'string') {
      const [host, container] = port.split(':');
      published.push({ service: name, hostIp: port.split(':').length === 3 ? host : '0.0.0.0', published: port.split(':').at(-2), container });
    } else {
      published.push({ service: name, hostIp: port.host_ip ?? '0.0.0.0', published: String(port.published), container: String(port.target) });
    }
  }
}
check('netdata publishes no host port', !published.some((entry) => entry.service === 'netdata'));
check(
  'proxy is the only 19999 publisher and it is loopback',
  published.some(
    (entry) =>
      entry.service === 'proxy' &&
      entry.hostIp === '127.0.0.1' &&
      entry.published === '19999',
  ) && !published.some((entry) => entry.published === '19999' && entry.service !== 'proxy'),
  JSON.stringify(published),
);
check(
  'no service publishes on all interfaces',
  published.every((entry) => entry.hostIp !== '0.0.0.0' && entry.hostIp !== '::'),
  JSON.stringify(published),
);

const nginx = await readText('proxy/nginx.conf');
check('proxy requires basic auth', /auth_basic\s+/.test(nginx));
check('proxy points at the htpasswd file', /auth_basic_user_file\s+\/etc\/nginx\/htpasswd/.test(nginx));
check('proxy forwards to netdata', /proxy_pass\s+http:\/\/netdata:19999/.test(nginx));
check('htpasswd exists and has an entry', (await readText('proxy/htpasswd')).includes(':'));

const netdata = parseIni(await readText('netdata.conf'));
check('health is enabled', netdata.health?.enabled === 'yes');
check(
  'tier 0 keeps 30 days',
  netdata.db?.['dbengine tier 0 retention time'] === '30d',
  netdata.db?.['dbengine tier 0 retention time'],
);
check('dbengine is the storage engine', netdata.db?.db === 'dbengine');
check(
  'management API is restricted to localhost',
  (netdata.web?.['allow management from'] ?? '').split(/\s+/).every((entry) => entry === 'localhost'),
  netdata.web?.['allow management from'],
);

const logOptions = services.netdata?.logging?.options ?? {};
check('container logs are size-bounded', Boolean(logOptions['max-size'] && logOptions['max-file']), JSON.stringify(logOptions));

const alarms = [];
for (const file of (await readdir(new URL('health.d/', ROOT))).sort()) {
  if (!file.endsWith('.conf')) continue;
  alarms.push(...parseHealth(await readText(`health.d/${file}`)));
}
check('at least seven custom alarms', alarms.length >= 7, String(alarms.length));
for (const alarm of alarms) {
  check(`${alarm.name} has on/lookup/units/every/to`, Boolean(alarm.on && alarm.lookup && alarm.units && alarm.every && alarm.to));
  check(`${alarm.name} has a threshold`, Boolean(alarm.warn || alarm.crit));
  check(`${alarm.name} has a notification delay`, Boolean(alarm.delay));
  check(
    `${alarm.name} has hysteresis`,
    /\$status/.test(alarm.warn ?? '') || /\$status/.test(alarm.crit ?? ''),
    `${alarm.warn ?? ''} / ${alarm.crit ?? ''}`,
  );
}

const contexts = alarms.map((alarm) => alarm.on).join(' ');
check('disk space covered', /disk\.space/.test(contexts));
check('inodes covered', /disk\.inodes/.test(contexts));
check('postgres connections covered', /postgres\.connections/.test(contexts));
check('postgres long queries covered', /postgres\.queries/.test(contexts));
check('redis memory covered', /redis\.memory/.test(contexts));
check('redis evictions covered', /redis\.keyspace/.test(contexts));
check('host load covered', /system\.load/.test(contexts));

const tests = JSON.parse(await readText('health-tests.json'));
const tested = new Set(tests.cases.map((entry) => entry.alarm));
check(
  'every alarm has a synthetic expression case',
  alarms.every((alarm) => tested.has(alarm.name)),
  [...tested].join(','),
);

const runbook = await readText('runbook.md');
for (const heading of ['Symptom', 'Check', 'Safe action', 'Escalation', 'Evidence']) {
  check(`runbook has ${heading}`, new RegExp(`^#+\\s*.*${heading}`, 'im').test(runbook));
}
check('runbook names at least four procedures', (runbook.match(/^##\s/gm) ?? []).length >= 4);
for (const match of runbook.matchAll(/\]\(([^)]+)\)/g)) {
  const target = match[1].split('#')[0];
  if (!target || /^(https?:|mailto:|#)/.test(target)) continue;
  const base = dirname(fileURLToPath(new URL('runbook.md', ROOT)));
  const resolved = new URL(`file://${base}/${target}`);
  check(`runbook link ${target}`, await exists(resolved.href.replace('file://', '')));
}

check('capacity note exists', await exists('CAPACITY.md'));
check('capacity note covers 7-day logs', /7[- ]day/i.test(await readText('CAPACITY.md')));

const configFiles = ['netdata.conf', 'docker-compose.yml'];
for (const file of (await readdir(new URL('go.d/', ROOT))).sort()) configFiles.push(`go.d/${file}`);
for (const file of (await readdir(new URL('health.d/', ROOT))).sort()) configFiles.push(`health.d/${file}`);
const credential = /^\s*(password|passwd|token|secret|api[_-]?key)\s*[:=]\s*(?!\$\{|FAKE_|\[REDACTED])/im;
for (const file of configFiles) {
  check(`${file} has no literal credential`, !credential.test(await readText(file)));
}

for (const file of ['go.d/postgres.conf', 'go.d/redis.conf']) {
  const config = parse(await readText(file));
  check(`${file} defines a job`, Array.isArray(config.jobs) && config.jobs.length > 0);
}

let failures = 0;
for (const result of results) {
  console.log(`${result.ok ? 'ok  ' : 'FAIL'} ${result.name}${result.ok || !result.detail ? '' : `: ${result.detail}`}`);
  if (!result.ok) failures += 1;
}
if (failures > 0) {
  console.error(`${failures} configuration check(s) failed`);
  process.exit(1);
}
console.log(`${results.length} configuration checks passed`);
