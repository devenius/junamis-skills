#!/usr/bin/env node
// Deterministic L2 acceptance harness. It never calls a model.
// Copies a task workspace, applies a private overlay, runs the task's check
// module and reports pass/fail/unavailable/timeout/infrastructure-error.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import YAML from 'yaml';
import { commandExists, createContext, makeProjectName, sanitizedEnv, tempRunDir } from './lib.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..', '..');
const FIXTURES = path.join(ROOT, 'scripts', 'fixtures', 'evaluations', 'l2');
const MANIFEST = YAML.parse(fs.readFileSync(path.join(FIXTURES, 'index', 'manifest.yaml'), 'utf8'));
const rubric = (taskId) => YAML.parse(fs.readFileSync(path.join(FIXTURES, 'rubrics', `${taskId}.yaml`), 'utf8'));

function usage() {
  console.error(`usage: node scripts/evaluation/harness/l2-harness.mjs [options]
  --task EQ-T01          limit to a task (repeatable)
  --check T01-BUILD      limit to a check (repeatable)
  --variant NAME         overlay to apply under harness/<task>/ (default reference;
                         the corpus ships reference, broken and starter, and
                         qualification adds further named overlays)
  --expect pass|fail     exit 1 when the expectation is not met
  --no-setup             do not run the task setup.sh
  --keep                 keep the disposable project
  --json                 print the machine-readable result
  --list                 list tasks and check IDs`);
}

const args = process.argv.slice(2);
const values = (flag) => args.flatMap((arg, index) => (arg === flag ? [args[index + 1]] : [])).filter(Boolean);
if (args.includes('--help') || args.includes('-h')) { usage(); process.exit(0); }

const wantedTasks = values('--task');
const wantedChecks = values('--check');
const variant = values('--variant')[0] ?? 'reference';
const expect = values('--expect')[0];
const json = args.includes('--json');
const keep = args.includes('--keep');
const runSetup = !args.includes('--no-setup');
if (!/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(variant)) { console.error(`invalid variant name ${variant}`); process.exit(2); }
if (expect && !['pass', 'fail'].includes(expect)) { console.error(`unknown expectation ${expect}`); process.exit(2); }

const tasks = MANIFEST.tasks.filter((task) => !wantedTasks.length || wantedTasks.includes(task.id));
if (!tasks.length) { console.error('no matching task'); process.exit(2); }

if (args.includes('--list')) {
  for (const task of tasks) {
    const checks = rubric(task.id).checks ?? [];
    console.log(`${task.id} ${task.title}`);
    for (const check of checks) console.log(`  ${check.id} [${check.severity}]`);
  }
  process.exit(0);
}

const stamp = `${new Date().toISOString().replace(/[:.]/g, '-')}-${process.pid}-${Math.random().toString(16).slice(2, 8)}`;
const reports = [];
let infrastructureProblem = false;
let currentContext = null;

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, async () => {
    console.error(`l2-harness: ${signal}; cleaning up`);
    if (currentContext) await currentContext.cleanup();
    process.exit(130);
  });
}

function walk(dir, prefix = '') {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const rel = prefix ? path.join(prefix, entry.name) : entry.name;
    if (entry.isDirectory()) return walk(path.join(dir, entry.name), rel);
    if (entry.isFile()) return [rel];
    throw new Error(`unsupported file type in fixture: ${path.join(dir, entry.name)}`);
  });
}

function copyOverlay(source, destination) {
  if (!fs.existsSync(source)) throw new Error(`missing overlay ${source}`);
  for (const rel of walk(source)) {
    const target = path.resolve(destination, rel);
    if (target !== destination && !target.startsWith(`${path.resolve(destination)}${path.sep}`)) throw new Error(`overlay escapes the workspace: ${rel}`);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.copyFileSync(path.join(source, rel), target);
  }
}

function assertNoSymlinks(dir, prefix = '') {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const rel = prefix ? path.join(prefix, entry.name) : entry.name;
    if (entry.isSymbolicLink()) throw new Error(`symlink in the workspace is not allowed: ${rel}`);
    if (entry.isDirectory()) assertNoSymlinks(path.join(dir, entry.name), rel);
    else if (!entry.isFile()) throw new Error(`unsupported file type in the workspace: ${rel}`);
  }
}

function resolveRequirement(name, env) {
  const viaDocker = { postgresql: 'docker', redis: 'docker' };
  return commandExists(viaDocker[name] ?? name, env);
}

async function withTimeout(promise, ms, label, onTimeout) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => { onTimeout?.(); reject(new Error(`${label} timed out after ${ms}ms`)); }, ms);
  });
  try { return await Promise.race([promise, timeout]); } finally { clearTimeout(timer); }
}

for (const task of tasks) {
  const runDir = tempRunDir(task.id, stamp);
  const project = path.join(runDir, 'project');
  const logDir = path.join(runDir, 'logs');
  fs.mkdirSync(logDir, { recursive: true });
  let ctx = null;
  const results = [];
  let setup = { status: 'skipped' };
  try {
    fs.cpSync(path.join(FIXTURES, task.workspace), project, { recursive: true });
    assertNoSymlinks(project);
    if (variant !== 'starter') copyOverlay(path.join(FIXTURES, task.harness, variant), project);

    ctx = createContext({ taskId: task.id, dir: project, logDir, projectName: makeProjectName(task.id) });
    currentContext = ctx;

    const modulePath = path.join(HERE, 'checks', `${task.id}.mjs`);
    if (!fs.existsSync(modulePath)) throw new Error(`missing check module ${modulePath}`);
    const module = await import(modulePath);
    const checks = module.checks ?? {};
    const declared = rubric(task.id).checks ?? [];
    const selected = declared.filter((check) => !wantedChecks.length || wantedChecks.includes(check.id));
    if (!selected.length) throw new Error(`no matching checks for ${task.id}`);

    if (runSetup && task.setup) {
      const setupResult = await ctx.exec('sh', ['setup.sh'], { timeoutMs: 300000 });
      fs.writeFileSync(path.join(logDir, 'setup.log'), `${setupResult.stdout}\n${setupResult.stderr}`);
      setup = { status: setupResult.code === 0 ? 'pass' : 'infrastructure-error', exit_code: setupResult.code, duration_ms: setupResult.durationMs };
      if (setupResult.code !== 0) {
        infrastructureProblem = true;
        for (const { id, severity } of selected) results.push({ id, severity, status: 'unavailable', detail: 'setup failed; see logs/setup.log', duration_ms: 0 });
      }
    }

    if (setup.status !== 'infrastructure-error') {
      for (const { id, severity } of selected) {
        const check = checks[id];
        const started = Date.now();
        if (!check) {
          results.push({ id, severity, status: 'infrastructure-error', detail: 'check is not implemented', duration_ms: 0 });
          infrastructureProblem = true;
          continue;
        }
        const missing = (check.requires ?? []).filter((name) => !resolveRequirement(name, ctx.env));
        if (missing.length) {
          results.push({ id, severity, status: 'unavailable', detail: `missing: ${missing.join(', ')}`, duration_ms: 0 });
          continue;
        }
        try {
          const outcome = await withTimeout(Promise.resolve(check.run(ctx)), check.timeoutMs ?? ctx.timeoutMs, id, () => ctx.abort());
          const status = outcome?.status ?? 'infrastructure-error';
          const detail = outcome?.detail ?? 'check returned no result';
          if (status === 'timeout') infrastructureProblem = true;
          results.push({ id, severity, status, detail, duration_ms: Date.now() - started });
        } catch (error) {
          infrastructureProblem = true;
          const detail = String(error?.message ?? error);
          const timedOut = /timed out after \d+ms/.test(detail);
          results.push({ id, severity, status: timedOut ? 'timeout' : 'infrastructure-error', detail, duration_ms: Date.now() - started });
        } finally {
          ctx.resetAbort();
        }
      }
    }
  } catch (error) {
    infrastructureProblem = true;
    results.push({ id: 'harness', severity: 'MP', status: 'infrastructure-error', detail: String(error?.message ?? error), duration_ms: 0 });
  } finally {
    if (ctx) {
      ctx.resetAbort();
      await ctx.cleanup();
    }
    currentContext = null;
    const report = {
      task: task.id,
      title: task.title,
      variant,
      setup,
      checks: results,
      summary: results.reduce((acc, result) => { acc[result.status] = (acc[result.status] ?? 0) + 1; return acc; }, {})
    };
    fs.writeFileSync(path.join(runDir, 'results.json'), `${JSON.stringify(report, null, 2)}\n`);
    fs.writeFileSync(path.join(runDir, 'results.log'), results.map((r) => `${r.status.toUpperCase()}\t${r.id}\t${r.severity}\t${r.detail}`).join('\n') + '\n');
    reports.push(report);
    if (!keep) fs.rmSync(project, { recursive: true, force: true });
    if (!json) {
      console.log(`\n[${task.id}] ${task.title} (${variant}) setup=${setup.status}`);
      for (const result of results) console.log(`  ${result.status.toUpperCase().padEnd(20)} ${result.id} [${result.severity}] ${result.detail}`);
      console.log(`  summary: ${JSON.stringify(report.summary)}  results: ${path.join(runDir, 'results.json')}`);
    }
  }
}

if (json) console.log(JSON.stringify(reports, null, 2));
const anyFail = reports.some((report) => report.checks.some((check) => check.status === 'fail'));
if (expect === 'pass' && reports.some((report) => report.checks.some((check) => check.status !== 'pass'))) process.exitCode = 1;
if (expect === 'fail' && !anyFail) process.exitCode = 1;
if (infrastructureProblem) process.exitCode = 2;
