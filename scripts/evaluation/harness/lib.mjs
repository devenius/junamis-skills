import { spawn, spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const pass = (detail) => ({ status: 'pass', detail });
export const fail = (detail) => ({ status: 'fail', detail });
export const unavailable = (detail) => ({ status: 'unavailable', detail });

const MAX_STREAM_BYTES = 2 * 1024 * 1024;

function appendCapped(current, chunk) {
  const next = current + chunk;
  return next.length <= MAX_STREAM_BYTES ? next : next.slice(next.length - MAX_STREAM_BYTES);
}

function resolveInside(root, rel) {
  const target = path.resolve(root, rel);
  if (target !== root && !target.startsWith(`${path.resolve(root)}${path.sep}`)) throw new Error(`path escapes the workspace: ${rel}`);
  return target;
}

/**
 * Run a process in its own process group with a hard timeout.
 * Returns { code, signal, stdout, stderr, timedOut, aborted, spawnError, truncated, durationMs }.
 */
export function runProcess(command, args, { cwd, env, timeoutMs = 120000, signal } = {}) {
  return new Promise((resolve) => {
    const started = Date.now();
    let child;
    try {
      child = spawn(command, args, { cwd, env, detached: true, stdio: ['ignore', 'pipe', 'pipe'] });
    } catch (error) {
      resolve({ code: null, signal: null, stdout: '', stderr: String(error?.message ?? error), timedOut: false, aborted: false, spawnError: true, truncated: false, durationMs: 0 });
      return;
    }
    let stdout = '';
    let stderr = '';
    let timedOut = false;
    let aborted = false;
    let spawnError = false;
    let truncated = false;
    let killTimer;
    const killGroup = (sig) => {
      try { process.kill(-child.pid, sig); } catch { /* already gone */ }
    };
    const terminate = () => {
      killGroup('SIGTERM');
      killTimer = setTimeout(() => killGroup('SIGKILL'), 5000);
      killTimer.unref?.();
    };
    const timer = setTimeout(() => { timedOut = true; terminate(); }, timeoutMs);
    const onAbort = () => { aborted = true; terminate(); };
    if (signal) {
      if (signal.aborted) onAbort();
      else signal.addEventListener('abort', onAbort, { once: true });
    }
    const record = (current, chunk) => {
      const next = appendCapped(current, chunk);
      if (next.length !== current.length + chunk.length) truncated = true;
      return next;
    };
    child.stdout.on('data', (chunk) => { stdout = record(stdout, chunk); });
    child.stderr.on('data', (chunk) => { stderr = record(stderr, chunk); });
    child.on('error', (error) => { spawnError = true; stderr = record(stderr, `\n${error.message}`); });
    child.on('close', (code, sig) => {
      clearTimeout(timer);
      if (killTimer) clearTimeout(killTimer);
      if (signal) signal.removeEventListener('abort', onAbort);
      // Reap anything left in the group after the direct child exits.
      killGroup('SIGKILL');
      resolve({ code, signal: sig, stdout, stderr, timedOut, aborted, spawnError, truncated, durationMs: Date.now() - started });
    });
  });
}

export function sanitizedEnv(extra = {}) {
  return {
    PATH: process.env.PATH ?? '/usr/local/bin:/usr/bin:/bin',
    LANG: 'C.UTF-8',
    LC_ALL: 'C.UTF-8',
    CI: 'true',
    ...extra
  };
}

export function commandExists(command, env = sanitizedEnv()) {
  return spawnSync('sh', ['-c', 'command -v "$1" >/dev/null 2>&1', 'sh', command], { env, encoding: 'utf8', timeout: 5000 }).status === 0;
}

export function fileHash(file) {
  return `sha256:${crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')}`;
}

export function makeProjectName(taskId) {
  return `junamis-l2-${taskId.toLowerCase()}-${process.pid}-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`.replace(/[^a-z0-9-]/g, '-');
}

export function createContext({ taskId, dir, logDir, projectName, timeoutMs = 120000 }) {
  const cleanups = [];
  let controller = new AbortController();
  const home = path.join(logDir, 'home');
  const tmp = path.join(logDir, 'tmp');
  fs.mkdirSync(home, { recursive: true });
  fs.mkdirSync(tmp, { recursive: true });
  const env = sanitizedEnv({ HOME: home, TMPDIR: tmp });

  const ctx = {
    taskId,
    dir,
    logDir,
    projectName,
    env,
    timeoutMs,
    get signal() { return controller.signal; },
    abort() { controller.abort(); },
    // A check timeout aborts only that check. Reset before the next check and
    // before cleanup, so teardown commands are never killed by a stale abort.
    resetAbort() { controller = new AbortController(); },
    onCleanup(fn) { cleanups.push(fn); },
    async cleanup() {
      for (const fn of cleanups.reverse()) {
        try { await fn(); } catch (error) {
          fs.appendFileSync(path.join(logDir, 'cleanup.log'), `${String(error?.message ?? error)}\n`);
        }
      }
    },
    exec(command, args = [], options = {}) {
      return runProcess(command, args, {
        cwd: options.cwd ?? dir,
        env: { ...env, ...(options.env ?? {}) },
        timeoutMs: options.timeoutMs ?? timeoutMs,
        signal: controller.signal
      });
    },
    sh(script, options = {}) {
      return runProcess('sh', ['-c', script], {
        cwd: options.cwd ?? dir,
        env: { ...env, ...(options.env ?? {}) },
        timeoutMs: options.timeoutMs ?? timeoutMs,
        signal: controller.signal
      });
    },
    docker(args = [], options = {}) {
      return runProcess('docker', args, {
        cwd: options.cwd ?? dir,
        env,
        timeoutMs: options.timeoutMs ?? timeoutMs,
        signal: controller.signal
      });
    },
    compose(args = [], options = {}) {
      return runProcess('docker', ['compose', '-p', projectName, ...args], {
        cwd: options.cwd ?? dir,
        env,
        timeoutMs: options.timeoutMs ?? timeoutMs,
        signal: controller.signal
      });
    },
    read(rel) { return fs.readFileSync(resolveInside(dir, rel), 'utf8'); },
    exists(rel) { return fs.existsSync(resolveInside(dir, rel)); },
    hash(rel) { return fileHash(resolveInside(dir, rel)); }
  };
  return ctx;
}

export function tempRunDir(taskId, stamp) {
  const base = process.env.JUNAMIS_L2_RUNS ?? path.join(os.tmpdir(), 'junamis-l2-harness-runs');
  const dir = path.join(base, stamp, taskId);
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}
