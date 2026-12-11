#!/usr/bin/env node
// Optional L1 executable evaluation runner. It is NOT part of `pnpm check`.
// Default is a dry plan; pass --run to execute in a disposable copy.
//
// Hardening (batch B3):
//   L1H-1 process-group kill on timeout        L1H-7 private out dir and 0600 logs
//   L1H-2 userspace aggregate limits          L1H-8 zero-run is not success
//   L1H-3 netns when available, else documented downgrade   L1H-9 requires + requires_version
//   L1H-4 finally cleanup + signal handlers   L1H-10 denylist is defense in depth only
//   L1H-5 lstat fixture validation           L1H-11 private HOME/TMPDIR + env allowlist
//   L1H-6 fixture tree hash in the log        L1H-12 symlink/hardlink rejection
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync, execFileSync } from 'node:child_process';
import YAML from 'yaml';
import { ROOT, loadCatalog, idsOf, rel } from '../lib/common.mjs';
import { validateL1Manifest } from '../lib/rules.mjs';
import { inspectFixtureTree, hashFixtureTree, checkVersionOutput, processTreeUsage, descendantPids, verifyCopiedTree } from './l1-guard.mjs';

const args = process.argv.slice(2);
const run = args.includes('--run');
const flag = (name, fallback) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : fallback; };
if (args.includes('--out') && !flag('--out')) { console.error('l1: --out requires a directory'); process.exit(1); }
const outDir = path.resolve(flag('--out', path.join(os.tmpdir(), 'junamis-l1-runs')));
if (args.includes('--work-dir') && !flag('--work-dir')) { console.error('l1: --work-dir requires a directory'); process.exit(1); }
const workDir = path.resolve(flag('--work-dir', os.tmpdir()));
const manifestDir = path.resolve(flag('--manifest-dir', path.join(ROOT, 'scripts', 'fixtures', 'evaluations', 'l1')));
const realRepo = fs.realpathSync(ROOT);
if (workDir === realRepo || workDir.startsWith(`${realRepo}${path.sep}`)) { console.error(`l1: --work-dir must be outside the repository (${workDir})`); process.exit(1); }
const allowEmpty = args.includes('--allow-empty');
const allowNetwork = args.includes('--allow-network');
const limits = {
  memoryMb: Number(flag('--memory-mb', 2048)),
  pids: Number(flag('--pids', 256)),
  diskMb: Number(flag('--disk-mb', 512)),
  fileSizeMb: Number(flag('--file-size-mb', 64)),
  cpuSeconds: Number(flag('--cpu-seconds', 120)),
  inodes: Number(flag('--inodes', 100000)),
};
const catalogIds = idsOf(loadCatalog());
for (const [key, value] of Object.entries(limits)) {
  if (!Number.isFinite(value) || value <= 0) { console.error(`l1: invalid resource limit ${key}=${value}`); process.exit(2); }
}

// Optional kernel isolation through unprivileged user namespaces. A mount
// namespace lets the runner remount the host read-only while keeping the
// disposable root writable; a network namespace enforces network:none.
const absolutePathEntries = (process.env.PATH || '').split(':').filter((p) => path.isAbsolute(p));
const unshareBin = absolutePathEntries.map((p) => path.join(p, 'unshare')).find((p) => { try { fs.accessSync(p, fs.constants.X_OK); return true; } catch { return false; } }) || null;
// Test seam for the hostile-isolation test. Not a user setting: it only chooses
// which home directory the mount-namespace hiding is exercised against.
const hostHome = process.env.JUNAMIS_L1_TEST_HOST_HOME || os.homedir();
const namespaces = (() => {
  const unshare = unshareBin;
  if (!unshare) return { mount: false, net: false };
  const probeMount = () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'junamis-l1-ns-'));
    try {
      return spawnSync(unshare, ['--user', '--map-root-user', '--mount', 'sh', '-c', 'mount --make-rprivate / 2>/dev/null && mount --bind "$1" "$1" && mount -o remount,ro,bind / 2>/dev/null', 'sh', dir], { stdio: 'ignore', timeout: 15000 }).status === 0;
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  };
  return {
    mount: probeMount(),
    net: spawnSync(unshare, ['--user', '--map-root-user', '--net', 'true'], { stdio: 'ignore', timeout: 15000 }).status === 0
  };
})();

function isolateCommand(shellCommand, rootDir, enforceNetwork, dockerAccess = false) {
  const useMount = namespaces.mount;
  const useNet = enforceNetwork && namespaces.net;
  if (!useMount && !useNet) return { command: '/bin/sh', args: ['-c', shellCommand] };
  const flags = ['--user', '--map-root-user'];
  if (useMount) flags.push('--mount');
  if (useNet) flags.push('--net');
  let setup = '';
  if (useMount) {
    fs.mkdirSync(path.join(rootDir, 'empty'), { recursive: true });
    fs.writeFileSync(path.join(rootDir, 'empty-file'), '');
    setup = [
      'mount --make-rprivate / 2>/dev/null || exit 90',
      'mount --bind "$1" "$1" || exit 91',
      'mount -o remount,ro,bind / 2>/dev/null || exit 92',
      '[ -d /dev/shm ] && { mount --bind "$1/empty" /dev/shm 2>/dev/null || true; }',
      dockerAccess ? '' : 'for s in /var/run/docker.sock /run/docker.sock; do [ -e "$s" ] && { mount --bind "$1/empty-file" "$s" 2>/dev/null || true; }; done',
      useNet ? 'if command -v ip >/dev/null 2>&1; then ip link set lo up 2>/dev/null || true; fi' : '',
      // Best effort: a fixture with CAP_SYS_ADMIN in this namespace can unmount these.
      'for p in "$3/.ssh" "$3/.aws" "$3/.gnupg" "$3/.config" "$3/.netrc" "$3/.docker" "$3/.kube" "$3/.npmrc" "$3/.pypirc" "$3/.git-credentials"; do if [ -d "$p" ]; then mount --bind "$1/empty" "$p" 2>/dev/null && echo "hidden: $p" >&2; elif [ -f "$p" ]; then mount --bind "$1/empty-file" "$p" 2>/dev/null && echo "hidden: $p" >&2; fi; done'
    ].filter(Boolean).join('; ');
  }
  return {
    command: unshareBin,
    args: [...flags, 'sh', '-c', `${setup}\nexec /bin/sh -c "$2"`, 'sh', rootDir, shellCommand, hostHome]
  };
}

// L1H-7: never write into the repository.

const manifests = fs.existsSync(manifestDir) ? fs.readdirSync(manifestDir).filter((f) => f.endsWith('.yaml')).sort() : [];
if (!manifests.length) { console.error(`l1: no manifests under ${rel(manifestDir) || manifestDir}`); process.exit(1); }

const errors = [];
const valid = [];
for (const name of manifests) {
  const file = path.join(manifestDir, name);
  let doc;
  try { doc = YAML.parse(fs.readFileSync(file, 'utf8')); } catch (e) { errors.push(`${name}: ${e.message}`); continue; }
  for (const err of validateL1Manifest(doc, catalogIds, [ROOT, os.homedir()])) errors.push(`${name}: ${err}`);
  const fixtureAbs = path.resolve(ROOT, doc?.fixture || '');
  const allowedRoot = path.join(ROOT, 'scripts', 'fixtures', 'evaluations', 'l1');
  if (!fixtureAbs.startsWith(allowedRoot + path.sep)) errors.push(`${name}: fixture escapes the L1 fixtures directory`);
  const inspected = inspectFixtureTree(fixtureAbs);
  for (const err of inspected.errors) errors.push(`${name}: ${err}`);
  valid.push({ name, doc, fixtureAbs, inspected });
}
if (errors.length) {
  console.error(`l1: ${errors.length} problem(s)`);
  for (const e of errors) console.error(`- ${e}`);
  process.exit(1);
}

console.log(`l1: ${valid.length} manifest(s) valid`);
console.log(`note: network namespace ${namespaces.net ? 'available: network:none is enforced' : 'unavailable: network_enforced=false, documentation-only'}.`);
console.log(`note: mount namespace ${namespaces.mount ? 'available: the host is remounted read-only and the disposable root stays writable' : 'unavailable: host filesystem isolation is not enforced'}.`);
console.log('note: resource limits are userspace aggregate monitoring plus per-process ulimit, not cgroup v2.');
console.log('note: L1 is NOT a complete sandbox. Fixtures are reviewed, repository-owned code; the denylist is defense in depth.');
for (const { name, doc } of valid) {
  console.log(`\n[${name}] skill=${doc.skill} network=${doc.network} timeout=${doc.timeout_seconds}s`);
  for (const cmd of doc.commands) console.log(`  $ ${cmd}`);
}
if (run) {
  for (const { name, doc } of valid) if (doc.network !== 'none' && !allowNetwork) { console.error(`l1: ${name} declares network=${doc.network}; re-run with --allow-network to accept it`); process.exit(1); }
} else {
  console.log('\nl1: dry plan only. Re-run with --run to execute in a disposable copy.');
  process.exit(0);
}

// L1H-7: never write into the repository (only when a run will write logs).
const outExisted = fs.existsSync(outDir);
fs.mkdirSync(outDir, { recursive: true, mode: 0o700 });
try { fs.chmodSync(outDir, 0o700); } catch { /* best effort */ }
const realOut = fs.realpathSync(outDir);
const realRoot = fs.realpathSync(ROOT);
if (realOut === realRoot || realOut.startsWith(realRoot + path.sep)) {
  if (!outExisted) fs.rmSync(outDir, { recursive: true, force: true });
  console.error(`l1: --out must be outside the repository (${realOut})`);
  process.exit(1);
}

const active = new Set();
let currentChild = null;
const cleanupAll = () => {
  if (currentChild) { try { process.kill(-currentChild, 'SIGKILL'); } catch { /* gone */ } }
  for (const dir of active) { try { fs.rmSync(dir, { recursive: true, force: true }); } catch { /* best effort */ } }
  active.clear();
};
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) {
  process.on(sig, () => { cleanupAll(); console.error(`\nl1: ${sig} received; killed the process group and removed temp dirs`); process.exit(130); });
}

const dirUsage = (dir) => {
  let total = 0;
  let inodes = 0;
  const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); const st = fs.lstatSync(p); if (st.isDirectory()) walk(p); else { inodes++; if (st.isFile()) total += st.size; } } };
  try { walk(dir); } catch { /* racing writes */ }
  return { kb: Math.round(total / 1024), inodes };
};
const probeEnv = { PATH: process.env.PATH || '/usr/local/bin:/usr/bin:/bin', LANG: 'C.UTF-8', LC_ALL: 'C.UTF-8', CI: 'true' };
// requires_version must not turn a manifest into arbitrary host command execution.
const VERSION_PROBE_ALLOWLIST = new Set(['node', 'go', 'cargo', 'rustc', 'python3', 'docker', 'bash', 'sh', 'shellcheck', 'sqlite3', 'git', 'pnpm', 'npm']);
// Resolve allowlisted probes once, before any fixture can write to a PATH entry.
const trustedCommands = new Map();
for (const name of VERSION_PROBE_ALLOWLIST) {
  const found = absolutePathEntries.map((p) => path.join(p, name)).find((p) => { try { fs.accessSync(p, fs.constants.X_OK); return true; } catch { return false; } });
  if (found) trustedCommands.set(name, found);
}
const hasCommand = (cmd) => { try { execFileSync('/bin/sh', ['-c', 'command -v "$1"', 'sh', cmd], { stdio: 'ignore', env: probeEnv, timeout: 15000 }); return true; } catch { return false; } };
const commandVersion = (cmd) => {
  const binary = trustedCommands.get(cmd);
  if (!binary) return '';
  for (const probe of [`${binary} --version`, `${binary} version`]) {
    try { return execFileSync('/bin/sh', ['-c', `"$1" ${probe.endsWith('--version') ? '--version' : 'version'} 2>&1`, 'sh', binary], { encoding: 'utf8', timeout: 15000, env: probeEnv }); } catch { /* try next */ }
  }
  return '';
};

function killTree(pid, sig) {
  try { process.kill(-pid, sig); } catch { /* group gone */ }
  for (const p of descendantPids(pid)) { try { process.kill(p, sig); } catch { /* gone */ } }
}

function runInGroup(cmd, cwd, timeoutMs, rootDir, enforceNetwork, dockerAccess) {
  return new Promise((resolve) => {
    const shellCommand = `ulimit -f ${limits.fileSizeMb * 1024} 2>/dev/null || true; ulimit -c 0 2>/dev/null || true; ${cmd}`;
    const isolated = isolateCommand(shellCommand, rootDir, enforceNetwork, dockerAccess);
    const child = spawn(isolated.command, isolated.args, {
      cwd, detached: true, stdio: ['ignore', 'pipe', 'pipe'],
      env: { PATH: process.env.PATH || '/usr/local/bin:/usr/bin:/bin', HOME: path.join(path.dirname(cwd), 'home'), TMPDIR: path.join(path.dirname(cwd), 'tmpdir'), LANG: 'C.UTF-8', CI: 'true' },
    });
    currentChild = child.pid;
    let stdout = '';
    let stderr = '';
    let killedFor = null;
    let graceTimer = null;
    child.stdout.on('data', (d) => { stdout += d; });
    child.stderr.on('data', (d) => { stderr += d; });
    const timer = setTimeout(() => {
      killedFor = 'timeout';
      killTree(child.pid, 'SIGTERM');
      graceTimer = setTimeout(() => killTree(child.pid, 'SIGKILL'), 2000);
      graceTimer.unref();
    }, timeoutMs);
    const monitor = setInterval(() => {
      if (!child.pid || child.exitCode !== null) return;
      const { rssKb, count, cpuTicks } = processTreeUsage(child.pid);
      const usage = dirUsage(rootDir || cwd);
      if (rssKb > limits.memoryMb * 1024) killedFor = 'memory-limit';
      else if (count > limits.pids) killedFor = 'pids-limit';
      else if (cpuTicks / 100 > limits.cpuSeconds) killedFor = 'cpu-limit';
      else if (usage.kb > limits.diskMb * 1024 || usage.inodes > limits.inodes) killedFor = 'disk-limit';
      if (killedFor) killTree(child.pid, 'SIGKILL');
    }, 200);
    child.on('close', (code, signal) => {
      clearTimeout(timer);
      if (graceTimer) clearTimeout(graceTimer);
      clearInterval(monitor);
      if (child.pid) killTree(child.pid, 'SIGKILL');
      currentChild = null;
      if ([90, 91, 92].includes(code) || (code !== 0 && /unshare:/.test(stderr))) killedFor = 'isolation-setup-failed';
      resolve({ code: code === null ? 124 : code, signal, stdout, stderr, killedFor });
    });
  });
}

let failed = false;
let unavailable = 0;
let executed = 0;
for (const { name, doc, fixtureAbs, inspected } of valid) {
  const missing = (Array.isArray(doc.requires) ? doc.requires : []).filter((c) => !hasCommand(c));
  if (missing.length) { unavailable++; console.log(`\n${doc.skill}: unavailable (missing ${missing.join(', ')})`); continue; }
  const versionProblems = [];
  for (const spec of doc.requires_version || []) {
    const parsed = /^([A-Za-z0-9._-]+)>=/.exec(spec);
    if (!parsed) { versionProblems.push(`invalid requires_version ${spec}`); continue; }
    if (!VERSION_PROBE_ALLOWLIST.has(parsed[1])) { versionProblems.push(`requires_version command is not allowlisted: ${parsed[1]}`); continue; }
    const check = checkVersionOutput(spec, commandVersion(parsed[1]));
    if (!check.ok) versionProblems.push(check.reason);
  }
  if (versionProblems.length) { unavailable++; console.log(`\n${doc.skill}: unavailable (${versionProblems.join('; ')})`); continue; }
  const dockerAccess = (Array.isArray(doc.requires) && doc.requires.includes('docker')) || doc.commands.some((c) => /\bdocker\b/.test(c));
  if (doc.network === 'none' && (!namespaces.net || dockerAccess) && !allowNetwork) {
    unavailable++;
    console.log(`\n${doc.skill}: unavailable (${dockerAccess ? 'Docker access makes network:none unenforceable' : 'network:none cannot be enforced on this host'}; pass --allow-network to accept a documented downgrade)`);
    continue;
  }
  executed++;
  // The disposable root lives on the system temp filesystem (tmpfs here), so a
  // mount namespace can remount the host overlay read-only without making the
  // work copy read-only. Resource limits bound its size.
  const base = path.join(workDir, 'junamis-l1');
  fs.mkdirSync(base, { recursive: true, mode: 0o700 });
  const realBase = fs.realpathSync(base);
  if (realBase === realRepo || realBase.startsWith(`${realRepo}${path.sep}`)) { console.error(`l1: work dir resolves inside the repository (${realBase})`); process.exit(1); }
  const tmp = fs.mkdtempSync(path.join(base, path.sep));
  active.add(tmp);
  const work = path.join(tmp, 'project');
  let exit = 0;
  let isolationFailed = false;
  let logFile;
  let logFd = null;
  try {
    fs.mkdirSync(path.join(tmp, 'home'), { mode: 0o700 });
    fs.mkdirSync(path.join(tmp, 'tmpdir'), { mode: 0o700 });
    fs.cpSync(fixtureAbs, work, { recursive: true, dereference: false });
    for (const err of verifyCopiedTree(fixtureAbs, work, inspected.files)) throw new Error(err);
    const stamp = `${new Date().toISOString().replace(/[:.]/g, '-')}-${process.pid}-${Math.random().toString(16).slice(2, 8)}`;
    logFile = path.join(outDir, `${name.replace(/.yaml$/, '')}-${stamp}.log`);
    const treeHash = hashFixtureTree(fixtureAbs, inspected.files);
    const networkEnforced = doc.network === 'none' && namespaces.net && !dockerAccess;
    const header = `# L1 run\nskill: ${doc.skill}\nmanifest: ${name}\nfixture: ${rel(fixtureAbs) || doc.fixture}\nfixture_files: ${inspected.files.length}\nfixture_tree_sha256: ${treeHash}\nnetwork: ${doc.network}\nnetwork_enforced: ${networkEnforced}\nnetwork_mode: ${doc.network !== 'none' ? 'declared-open' : dockerAccess ? 'docker-shared' : networkEnforced ? 'net-namespace' : 'documentation-only'}\ndocker_access: ${dockerAccess} (the Docker daemon is outside the namespace and can reach the network and host)\nlimits: memory=${limits.memoryMb}MB pids=${limits.pids} cpu=${limits.cpuSeconds}s disk=${limits.diskMb}MB inodes=${limits.inodes} file=${limits.fileSizeMb}MB timeout=${doc.timeout_seconds}s (userspace aggregate; cgroup v2 unavailable)\nisolation: ${namespaces.mount ? 'root mount read-only in a private mount namespace; separately mounted tmpfs such as /tmp may remain writable; credential-bearing host home paths hidden on a best-effort basis; ' : ''}private HOME/TMPDIR under the disposable root and env allowlist${namespaces.mount ? '' : ' (host filesystem remains readable and writable; not a sandbox)'}\nstarted: ${new Date().toISOString()}\n\n`;
    // O_EXCL + a held descriptor: a fixture cannot pre-create the log as a
    // symlink and redirect our writes.
    logFd = fs.openSync(logFile, 'wx', 0o600);
    fs.writeSync(logFd, header);
    for (const cmd of doc.commands) {
      const res = await runInGroup(cmd, work, doc.timeout_seconds * 1000, tmp, doc.network === 'none', dockerAccess);
      fs.writeSync(logFd, `$ ${cmd}\n${res.stdout}${res.stderr}\n[exit ${res.code}${res.killedFor ? `, killed: ${res.killedFor}` : res.signal ? `, signal: ${res.signal}` : ''}]\n\n`);
      if (res.killedFor === 'isolation-setup-failed') { isolationFailed = true; exit = 1; break; }
      if (res.code !== 0) { exit = res.code || 124; break; }
    }
    fs.writeSync(logFd, `finished: ${new Date().toISOString()}\nresult: ${!isolationFailed && exit === (doc.expected_exit ?? 0) ? 'observed-success' : 'failed'}\n`);
  } finally {
    if (logFd !== null) fs.closeSync(logFd);
    fs.rmSync(tmp, { recursive: true, force: true });
    active.delete(tmp);
  }
  console.log(`\n${doc.skill}: exit ${exit} -> ${logFile}`);
  if (isolationFailed || exit !== (doc.expected_exit ?? 0)) failed = true;
}
if (executed === 0 && !allowEmpty) { console.error('\nl1: no fixture was executed (all unavailable); pass --allow-empty to accept'); failed = true; }
console.log(failed ? '\nl1: one or more fixtures failed' : `\nl1: all executed fixtures produced their expected exit (executed ${executed}, unavailable ${unavailable})`);
process.exit(failed ? 1 : 0);
