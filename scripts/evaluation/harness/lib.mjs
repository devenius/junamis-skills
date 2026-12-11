import { spawn, spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const pass = (detail) => ({ status: 'pass', detail });
export const fail = (detail) => ({ status: 'fail', detail });
export const unavailable = (detail) => ({ status: 'unavailable', detail });

/**
 * Run a process in its own process group with a hard timeout.
 * Returns { code, signal, stdout, stderr, timedOut, durationMs }.
 */
export function runProcess(command, args, { cwd, env, timeoutMs = 120000 } = {}) {
  return new Promise((resolve) => {
    const started = Date.now();
    let child;
    try {
      child = spawn(command, args, { cwd, env, detached: true, stdio: ['ignore', 'pipe', 'pipe'] });
    } catch (error) {
      resolve({ code: null, signal: null, stdout: '', stderr: String(error?.message ?? error), timedOut: false, durationMs: 0, spawnError: true });
      return;
    }
    let stdout = '';
    let stderr = '';
    let timedOut = false;
    const killGroup = (signal) => {
      try { process.kill(-child.pid, signal); } catch { /* already gone */ }
    };
    const timer = setTimeout(() => {
      timedOut = true;
      killGroup('SIGTERM');
      setTimeout(() => killGroup('SIGKILL'), 5000).unref?.();
    }, timeoutMs);
    child.stdout.on('data', (chunk) => { stdout += chunk; });
    child.stderr.on('data', (chunk) => { stderr += chunk; });
    child.on('error', (error) => { stderr += `\n${error.message}`; });
    child.on('close', (code, signal) => {
      clearTimeout(timer);
      // Reap anything left in the group after the direct child exits.
      killGroup('SIGKILL');
      resolve({ code, signal, stdout, stderr, timedOut, durationMs: Date.now() - started });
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
  return spawnSync('sh', ['-c', 'command -v "$1" >/dev/null 2>&1', 'sh', command], { env, encoding: 'utf8' }).status === 0;
}

export function fileHash(file) {
  return `sha256:${crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')}`;
}

export function makeProjectName(taskId) {
  return `junamis-l2-${taskId.toLowerCase()}-${process.pid}-${Date.now()}`.replace(/[^a-z0-9-]/g, '-');
}

export function createContext({ taskId, dir, logDir, projectName, timeoutMs = 120000 }) {
  const cleanups = [];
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
        timeoutMs: options.timeoutMs ?? timeoutMs
      });
    },
    sh(script, options = {}) {
      return runProcess('sh', ['-c', script], {
        cwd: options.cwd ?? dir,
        env: { ...env, ...(options.env ?? {}) },
        timeoutMs: options.timeoutMs ?? timeoutMs
      });
    },
    docker(args = [], options = {}) {
      return runProcess('docker', args, {
        cwd: options.cwd ?? dir,
        env,
        timeoutMs: options.timeoutMs ?? timeoutMs
      });
    },
    compose(args = [], options = {}) {
      return runProcess('docker', ['compose', '-p', projectName, ...args], {
        cwd: options.cwd ?? dir,
        env,
        timeoutMs: options.timeoutMs ?? timeoutMs
      });
    },
    read(rel) { return fs.readFileSync(path.join(dir, rel), 'utf8'); },
    exists(rel) { return fs.existsSync(path.join(dir, rel)); },
    hash(rel) { return fileHash(path.join(dir, rel)); }
  };
  return ctx;
}

export function tempRunDir(taskId, stamp) {
  const base = process.env.JUNAMIS_L2_RUNS ?? path.join(os.tmpdir(), 'junamis-l2-harness-runs');
  const dir = path.join(base, stamp, taskId);
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}
