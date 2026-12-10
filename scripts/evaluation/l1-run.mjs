#!/usr/bin/env node
// Optional L1 executable evaluation runner. It is NOT part of `pnpm check`.
// Default is a dry plan; pass --run to execute in a disposable copy.
//
// Hardening (batch B3):
//   L1H-1 process-group kill on timeout        L1H-7 private out dir and 0600 logs
//   L1H-2 userspace aggregate limits          L1H-8 zero-run is not success
//   L1H-3 network is documentation-only       L1H-9 requires + requires_version
//   L1H-4 finally cleanup + signal handlers   L1H-10 denylist is defense in depth only
//   L1H-5 lstat fixture validation           L1H-11 private HOME/TMPDIR + env allowlist
//   L1H-6 fixture tree hash in the log        L1H-12 symlink/hardlink rejection
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import YAML from 'yaml';
import { ROOT, loadCatalog, idsOf, rel } from '../lib/common.mjs';
import { validateL1Manifest } from '../lib/rules.mjs';
import { inspectFixtureTree, hashFixtureTree, checkVersionOutput, processTreeUsage, descendantPids, verifyCopiedTree } from './l1-guard.mjs';

const args = process.argv.slice(2);
const run = args.includes('--run');
const flag = (name, fallback) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : fallback; };
if (args.includes('--out') && !flag('--out')) { console.error('l1: --out requires a directory'); process.exit(1); }
const outDir = path.resolve(flag('--out', path.join(os.tmpdir(), 'junamis-l1-runs')));
const manifestDir = path.resolve(flag('--manifest-dir', path.join(ROOT, 'scripts', 'fixtures', 'evaluations', 'l1')));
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
console.log('note: network is documentation-only in this runner (network_enforced=false); no network namespace is created.');
console.log('note: resource limits are userspace aggregate monitoring plus per-process ulimit, not cgroup v2.');
console.log('note: L1 is NOT a sandbox. Fixtures are reviewed, repository-owned code; the denylist is defense in depth.');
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
const hasCommand = (cmd) => { try { execFileSync('/bin/sh', ['-c', 'command -v "$1"', 'sh', cmd], { stdio: 'ignore' }); return true; } catch { return false; } };
const commandVersion = (cmd) => {
  for (const probe of [`${cmd} --version`, `${cmd} version`]) {
    try { return execFileSync('/bin/sh', ['-c', `${probe} 2>&1`], { encoding: 'utf8', timeout: 15000 }); } catch { /* try next */ }
  }
  return '';
};

function killTree(pid, sig) {
  try { process.kill(-pid, sig); } catch { /* group gone */ }
  for (const p of descendantPids(pid)) { try { process.kill(p, sig); } catch { /* gone */ } }
}

function runInGroup(cmd, cwd, timeoutMs, rootDir) {
  return new Promise((resolve) => {
    const child = spawn('/bin/sh', ['-c', `ulimit -f ${limits.fileSizeMb * 1024} 2>/dev/null || true; ${cmd}`], {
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
    const check = checkVersionOutput(spec, commandVersion(parsed[1]));
    if (!check.ok) versionProblems.push(check.reason);
  }
  if (versionProblems.length) { unavailable++; console.log(`\n${doc.skill}: unavailable (${versionProblems.join('; ')})`); continue; }
  executed++;
  // Go (and other tools) ignore a module rooted in the system temp directory,
  // so the disposable root lives under the user cache with private HOME/TMPDIR.
  const base = path.join(process.env.XDG_CACHE_HOME || path.join(os.homedir(), '.cache'), 'junamis-l1');
  fs.mkdirSync(base, { recursive: true, mode: 0o700 });
  const tmp = fs.mkdtempSync(path.join(base, path.sep));
  active.add(tmp);
  const work = path.join(tmp, 'project');
  let exit = 0;
  let logFile;
  try {
    fs.mkdirSync(path.join(tmp, 'home'), { mode: 0o700 });
    fs.mkdirSync(path.join(tmp, 'tmpdir'), { mode: 0o700 });
    fs.cpSync(fixtureAbs, work, { recursive: true, dereference: false });
    for (const err of verifyCopiedTree(fixtureAbs, work, inspected.files)) throw new Error(err);
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    logFile = path.join(outDir, `${name.replace(/.yaml$/, '')}-${stamp}.log`);
    const treeHash = hashFixtureTree(fixtureAbs, inspected.files);
    let log = `# L1 run\nskill: ${doc.skill}\nmanifest: ${name}\nfixture: ${rel(fixtureAbs) || doc.fixture}\nfixture_files: ${inspected.files.length}\nfixture_tree_sha256: ${treeHash}\nnetwork: ${doc.network}\nnetwork_enforced: false\nnetwork_mode: documentation-only\nlimits: memory=${limits.memoryMb}MB pids=${limits.pids} cpu=${limits.cpuSeconds}s disk=${limits.diskMb}MB inodes=${limits.inodes} file=${limits.fileSizeMb}MB timeout=${doc.timeout_seconds}s\nisolation: private HOME/TMPDIR under the user cache and env allowlist (host filesystem remains readable; not a sandbox)\nstarted: ${new Date().toISOString()}\n\n`;
    for (const cmd of doc.commands) {
      log += `$ ${cmd}\n`;
      const res = await runInGroup(cmd, work, doc.timeout_seconds * 1000, tmp);
      log += `${res.stdout}${res.stderr}\n[exit ${res.code}${res.killedFor ? `, killed: ${res.killedFor}` : res.signal ? `, signal: ${res.signal}` : ''}]\n\n`;
      if (res.code !== 0) { exit = res.code || 124; break; }
    }
    log += `finished: ${new Date().toISOString()}\nresult: ${exit === (doc.expected_exit ?? 0) ? 'observed-success' : 'failed'}\n`;
    fs.writeFileSync(logFile, log, { mode: 0o600 });
    fs.chmodSync(logFile, 0o600);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
    active.delete(tmp);
  }
  console.log(`\n${doc.skill}: exit ${exit} -> ${logFile}`);
  if (exit !== (doc.expected_exit ?? 0)) failed = true;
}
if (executed === 0 && !allowEmpty) { console.error('\nl1: no fixture was executed (all unavailable); pass --allow-empty to accept'); failed = true; }
console.log(failed ? '\nl1: one or more fixtures failed' : `\nl1: all executed fixtures produced their expected exit (executed ${executed}, unavailable ${unavailable})`);
process.exit(failed ? 1 : 0);
