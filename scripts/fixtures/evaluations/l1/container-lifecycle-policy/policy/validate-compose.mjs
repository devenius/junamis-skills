#!/usr/bin/env node
// Static container policy for the L1-H fixture.
//
// This is a deliberately small checker for the subset of the Compose model the
// fixture uses. It reads the file (it never talks to the Docker daemon), so it
// can run inside the built image with only Node available. It is fixture-owned
// policy, not a general Compose linter.
import fs from 'node:fs';

const file = process.argv[2];
if (!file) {
  console.error('usage: validate-compose.mjs <compose.yaml>');
  process.exit(2);
}

const stripComment = (line) => {
  const i = line.indexOf('#');
  return i === -1 ? line : line.slice(0, i);
};
const unquote = (value) => value.replace(/^['"]/, '').replace(/['"]$/, '').trim();

const services = new Map();
const namedVolumes = new Set();
let section = null;
let current = null;
let listKey = null;
let listIndent = -1;

for (const raw of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
  const line = stripComment(raw);
  if (!line.trim()) continue;
  const indent = line.length - line.trimStart().length;
  const content = line.trim();

  if (indent === 0) {
    const m = /^([A-Za-z0-9_.-]+):\s*(.*)$/.exec(content);
    section = m ? m[1] : null;
    current = null;
    listKey = null;
    continue;
  }

  if (section === 'services') {
    if (indent === 2) {
      const m = /^([A-Za-z0-9_.-]+):\s*$/.exec(content);
      if (m) {
        current = { name: m[1], values: new Map(), lists: new Map() };
        services.set(m[1], current);
        listKey = null;
      }
      continue;
    }
    if (!current) continue;
    if (indent === 4) {
      const m = /^([A-Za-z0-9_.-]+):\s*(.*)$/.exec(content);
      if (!m) continue;
      const [, key, value] = m;
      if (value === '') {
        listKey = key;
        listIndent = indent;
        current.lists.set(key, []);
      } else {
        current.values.set(key, value);
        listKey = null;
      }
      continue;
    }
    if (listKey && indent > listIndent && content.startsWith('- ')) {
      current.lists.get(listKey).push(unquote(content.slice(2)));
    }
    continue;
  }

  if (section === 'volumes' && indent === 2) {
    const m = /^([A-Za-z0-9_.-]+):\s*$/.exec(content);
    if (m) namedVolumes.add(m[1]);
  }
}

if (services.size === 0) {
  console.error(`FAIL: ${file}: no services found (not a Compose model this checker understands)`);
  process.exit(1);
}

const problems = [];
const bad = (service, message) => problems.push(`${service}: ${message}`);

for (const service of services.values()) {
  const value = (key) => service.values.get(key);
  const list = (key) => service.lists.get(key) ?? [];
  const flag = (key) => ['true', 'yes', '1'].includes(unquote(value(key) ?? '').toLowerCase());

  if (flag('privileged')) bad(service.name, 'privileged: true grants all capabilities and host devices');
  if (value('pid') === 'host') bad(service.name, 'pid: host shares the host PID namespace');

  const networkMode = unquote(value('network_mode') ?? '');
  if (networkMode === 'host') bad(service.name, 'network_mode: host shares the host network namespace');
  else if (networkMode.startsWith('container:') || networkMode.startsWith('service:')) {
    bad(service.name, `network_mode: ${networkMode} joins another container namespace`);
  }

  const user = unquote(value('user') ?? '');
  const uid = user.split(':')[0];
  if (uid === 'root' || uid === '0') bad(service.name, `user: ${user || 'root'} runs the container as root`);

  if (list('devices').length) bad(service.name, 'devices: host devices must not be passed into the container');

  for (const mount of list('volumes')) {
    const parts = mount.split(':');
    if (parts.length < 2) continue; // anonymous volume
    const source = parts[0];
    if (source === '/') bad(service.name, `volume ${mount} bind-mounts the host root filesystem`);
    else if (source.includes('docker.sock')) bad(service.name, `volume ${mount} mounts the Docker socket (equivalent to host root)`);
    else if (source.startsWith('/') || source.startsWith('.') || source.startsWith('~')) {
      bad(service.name, `volume ${mount} is a host bind mount; use tmpfs or a declared named volume`);
    } else if (!namedVolumes.has(source)) {
      bad(service.name, `volume ${mount} uses named volume ${source} without a top-level declaration`);
    }
  }

  const capAdd = list('cap_add').map((c) => c.toUpperCase());
  if (capAdd.includes('ALL') || capAdd.includes('SYS_ADMIN')) {
    bad(service.name, `cap_add: ${capAdd.join(',')} re-adds broad capabilities`);
  }

  // Positive hardening contract for every service in this fixture.
  if (!flag('read_only')) bad(service.name, 'read_only: true is required');
  if (!list('tmpfs').length) bad(service.name, 'a bounded tmpfs is required for writable scratch space');
  if (!list('cap_drop').map((c) => c.toUpperCase()).includes('ALL')) bad(service.name, 'cap_drop: [ALL] is required');
  if (!list('security_opt').includes('no-new-privileges:true')) bad(service.name, 'security_opt: no-new-privileges:true is required');
  if (!(Number(value('pids_limit')) > 0)) bad(service.name, 'pids_limit must be set');
  if (!(Number.parseFloat(value('mem_limit') ?? '') > 0)) bad(service.name, 'mem_limit must be set');
  if (!(Number.parseFloat(value('cpus') ?? '') > 0)) bad(service.name, 'cpus must be set');
  if (!service.lists.has('healthcheck')) bad(service.name, 'a healthcheck is required');
  if (list('ports').length) bad(service.name, 'ports publish the service on the host; this fixture must stay internal');
}

if (problems.length) {
  console.error(`FAIL: ${file}: ${problems.length} policy problem(s)`);
  for (const problem of problems) console.error(`- ${problem}`);
  process.exit(1);
}
console.log(`PASS: ${file}: ${services.size} service(s) satisfy the container policy`);
