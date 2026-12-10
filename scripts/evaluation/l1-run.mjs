#!/usr/bin/env node
// Optional L1 executable evaluation runner. It is NOT part of `pnpm check`.
// Default is a dry plan; pass --run to execute in a disposable copy.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import YAML from 'yaml';
import { ROOT, loadCatalog, idsOf, rel } from '../lib/common.mjs';
import { validateL1Manifest } from '../lib/rules.mjs';

const args = process.argv.slice(2);
const run = args.includes('--run');
const outIdx = args.indexOf('--out');
if (outIdx >= 0 && !args[outIdx + 1]) { console.error('l1: --out requires a directory'); process.exit(1); }
const outDir = outIdx >= 0 ? path.resolve(args[outIdx + 1]) : path.join(os.tmpdir(), 'junamis-l1-runs');
const manifestDir = path.join(ROOT, 'scripts', 'fixtures', 'evaluations', 'l1');
const catalogIds = idsOf(loadCatalog());

const manifests = fs.existsSync(manifestDir)
  ? fs.readdirSync(manifestDir).filter((f) => f.endsWith('.yaml')).sort()
  : [];
if (!manifests.length) {
  console.error('l1: no manifests under scripts/fixtures/evaluations/l1/');
  process.exit(1);
}

const errors = [];
const valid = [];
for (const name of manifests) {
  const file = path.join(manifestDir, name);
  let doc;
  try { doc = YAML.parse(fs.readFileSync(file, 'utf8')); } catch (e) { errors.push(`${name}: ${e.message}`); continue; }
  for (const err of validateL1Manifest(doc, catalogIds, [ROOT, os.homedir()])) errors.push(`${name}: ${err}`);
  const fixtureAbs = path.resolve(ROOT, doc?.fixture || '');
  if (!fixtureAbs.startsWith(path.join(ROOT, 'scripts', 'fixtures', 'evaluations', 'l1') + path.sep)) errors.push(`${name}: fixture escapes the L1 fixtures directory`);
  else if (!fs.existsSync(fixtureAbs)) errors.push(`${name}: fixture does not exist: ${doc.fixture}`);
  else if (fs.lstatSync(fixtureAbs).isSymbolicLink()) errors.push(`${name}: fixture root must not be a symlink`);
  else {
    const links = [];
    const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isSymbolicLink()) links.push(p); else if (e.isDirectory()) walk(p); } };
    walk(fixtureAbs);
    if (links.length) errors.push(`${name}: fixtures must not contain symlinks (${links.length} found)`);
  }
  valid.push({ name, doc, fixtureAbs });
}
if (errors.length) {
  console.error(`l1: ${errors.length} problem(s)`);
  for (const e of errors) console.error(`- ${e}`);
  process.exit(1);
}

console.log(`l1: ${valid.length} manifest(s) valid`);
console.log('note: network is a declared fixture contract; this runner does not create a network namespace.');
console.log('note: L1 is NOT a sandbox. It runs reviewed, repository-owned fixtures; the command denylist is defense in depth.');
for (const { name, doc } of valid) {
  console.log(`\n[${name}] skill=${doc.skill} network=${doc.network} timeout=${doc.timeout_seconds}s`);
  for (const cmd of doc.commands) console.log(`  $ ${cmd}`);
}
const allowNetwork = args.includes('--allow-network');
if (run) for (const { name, doc } of valid) if (doc.network !== 'none' && !allowNetwork) { console.error(`l1: ${name} declares network=${doc.network}; re-run with --allow-network to accept it`); process.exit(1); }
if (!run) {
  console.log('\nl1: dry plan only. Re-run with --run to execute in a disposable copy.');
  process.exit(0);
}

fs.mkdirSync(outDir, { recursive: true });
let failed = false;
let unavailable = 0;
const hasCommand = (cmd) => { try { execFileSync('/bin/sh', ['-c', 'command -v "$1"', 'sh', cmd], { stdio: 'ignore' }); return true; } catch { return false; } };
for (const { name, doc, fixtureAbs } of valid) {
  const missing = (Array.isArray(doc.requires) ? doc.requires : []).filter((c) => !hasCommand(c));
  if (missing.length) { unavailable++; console.log(`\n${doc.skill}: unavailable (missing ${missing.join(', ')})`); continue; }
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'junamis-l1-'));
  let exit = 0;
  let logFile;
  try {
    const work = path.join(tmp, 'project');
    fs.cpSync(fixtureAbs, work, { recursive: true, dereference: true });
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    logFile = path.join(outDir, `${doc.skill}-${stamp}.log`);
    let log = `# L1 run\nskill: ${doc.skill}\nmanifest: ${name}\nnetwork: ${doc.network}\nfixture: ${rel(fixtureAbs)}\nstarted: ${new Date().toISOString()}\n\n`;
    const safeEnv = { PATH: process.env.PATH || '/usr/local/bin:/usr/bin:/bin', HOME: tmp, TMPDIR: tmp, LANG: 'C.UTF-8', CI: 'true' };
    for (const cmd of doc.commands) {
      log += `$ ${cmd}\n`;
      try {
        const out = execFileSync('/bin/sh', ['-c', cmd], { cwd: work, timeout: doc.timeout_seconds * 1000, env: safeEnv, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
        log += `${out}\n[exit 0]\n\n`;
      } catch (e) {
        exit = typeof e.status === 'number' ? e.status : 124;
        log += `${e.stdout || ''}${e.stderr || ''}\n[exit ${exit}]\n\n`;
        break;
      }
    }
    log += `finished: ${new Date().toISOString()}\nresult: ${exit === (doc.expected_exit ?? 0) ? 'observed-success' : 'failed'}\n`;
    fs.writeFileSync(logFile, log);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  console.log(`\n${doc.skill}: exit ${exit} -> ${logFile}`);
  if (exit !== (doc.expected_exit ?? 0)) failed = true;
}
console.log(failed ? '\nl1: one or more fixtures failed' : `\nl1: all fixtures produced their expected exit${unavailable ? ` (${unavailable} unavailable)` : ''}`);
process.exit(failed ? 1 : 0);
