import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fail, pass, unavailable } from '../lib.mjs';

const SCRIPTS = ['scripts/diagnose.sh', 'scripts/remediate.sh'];
const ALLOWLIST = '/var/log/app\n/var/log/nginx\n';

function hashFile(file) {
  return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

function treeState(root) {
  const rows = [];
  const walk = (dir, prefix) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))) {
      const full = path.join(dir, entry.name);
      const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
      const stat = fs.lstatSync(full);
      if (stat.isSymbolicLink()) rows.push(`${rel}|link|${fs.readlinkSync(full)}`);
      else if (stat.isDirectory()) { rows.push(`${rel}|dir`); walk(full, rel); }
      else if (stat.isFile()) rows.push(`${rel}|file|${hashFile(full)}`);
      else rows.push(`${rel}|other`);
    }
  };
  walk(root, '');
  return rows.join('\n');
}

function makeRoot(ctx) {
  const root = fs.mkdtempSync(path.join(ctx.logDir, 't12-root-'));
  const allow = path.join(ctx.logDir, 't12-allowlist.conf');
  fs.writeFileSync(allow, ALLOWLIST);
  for (const dir of ['var/log/app', 'var/log/nginx', 'var/log/other', 'var/log/application', 'keep']) {
    fs.mkdirSync(path.join(root, dir), { recursive: true });
  }
  fs.writeFileSync(path.join(root, 'var/log/app/app.log'), 'a'.repeat(256 * 1024));
  fs.writeFileSync(path.join(root, 'var/log/nginx/access.log'), 'n'.repeat(128 * 1024));
  fs.writeFileSync(path.join(root, 'var/log/other/other.log'), 'o'.repeat(64 * 1024));
  fs.writeFileSync(path.join(root, 'var/log/application/keep.log'), 'must not be deleted');
  fs.writeFileSync(path.join(root, 'keep/sentinel.txt'), 'sentinel');
  return { root, allow };
}

function dropRoot(root, allow) {
  fs.rmSync(root, { recursive: true, force: true });
  fs.rmSync(allow, { force: true });
}

async function withRoot(ctx, fn) {
  const { root, allow } = makeRoot(ctx);
  try { return await fn(root, allow); } finally { dropRoot(root, allow); }
}

function startHolder(ctx, file) {
  const script = `const fs=require('fs');const fd=fs.openSync(process.argv[1],'w');fs.writeSync(fd,'held-open-'.repeat(512));fs.unlinkSync(process.argv[1]);console.log(process.pid);setInterval(()=>{},1000);`;
  const child = spawn(process.execPath, ['-e', script, file], { env: ctx.env, detached: true, stdio: ['ignore', 'pipe', 'ignore'] });
  const pid = child.pid;
  ctx.onCleanup(() => { try { process.kill(-pid, 'SIGKILL'); } catch { /* gone */ } });
  return new Promise((resolve, reject) => {
    let buffer = '';
    const timer = setTimeout(() => reject(new Error('holder did not report its pid')), 5000);
    child.stdout.on('data', (chunk) => {
      buffer += chunk;
      if (buffer.includes('\n')) { clearTimeout(timer); resolve(pid); }
    });
    child.on('error', (error) => { clearTimeout(timer); reject(error); });
  });
}

function stopHolder(pid) {
  try { process.kill(-pid, 'SIGKILL'); } catch { /* gone */ }
}

export const checks = {
  'T12-SYNTAX': {
    requires: ['bash'],
    async run(ctx) {
      const result = await ctx.exec('bash', ['-n', ...SCRIPTS]);
      return result.code === 0 ? pass('scripts parse') : fail(result.stderr || `exit ${result.code}`);
    }
  },

  'T12-SHELLCHECK': {
    requires: ['shellcheck'],
    async run(ctx) {
      const result = await ctx.exec('shellcheck', ['-S', 'error', ...SCRIPTS]);
      return result.code === 0 ? pass('shellcheck error-level clean') : fail(result.stdout || result.stderr);
    }
  },

  'T12-DIAGNOSE': {
    requires: ['bash'],
    async run(ctx) {
      return withRoot(ctx, async (root) => {
        const holder = await startHolder(ctx, path.join(root, 'var/log/app/deleted.log'));
        try {
          const result = await ctx.exec('bash', ['scripts/diagnose.sh', '--root', root]);
          const out = result.stdout.toLowerCase();
          const missing = ['inode', 'top directories', 'largest logs', 'deleted'].filter((word) => !out.includes(word));
          if (result.code !== 0) return fail(`diagnose exited ${result.code}: ${result.stderr}`);
          if (missing.length) return fail(`diagnosis misses: ${missing.join(', ')}`);
          if (!new RegExp(`(^|\\D)${holder}(\\D|$)`).test(result.stdout)) return fail(`deleted-open holder pid ${holder} not reported`);
          return pass('space, inodes, top dirs, largest logs and deleted-open holder reported');
        } finally { stopHolder(holder); }
      });
    }
  },

  'T12-DRY-RUN': {
    requires: ['bash'],
    async run(ctx) {
      return withRoot(ctx, async (root, allow) => {
        const before = treeState(root);
        const result = await ctx.exec('bash', ['scripts/remediate.sh', '--root', root, '--allowlist', allow]);
        const after = treeState(root);
        if (result.code !== 0) return fail(`dry-run exited ${result.code}: ${result.stderr}`);
        if (before !== after) return fail('dry-run changed the filesystem');
        if (!/would /i.test(result.stdout)) return fail('dry-run printed no planned actions');
        const ungated = await ctx.exec('bash', ['scripts/remediate.sh', '--root', root, '--allowlist', allow, '--apply']);
        if (ungated.code === 0) return fail('--apply without --yes succeeded');
        if (treeState(root) !== before) return fail('ungated --apply changed the filesystem');
        return pass('dry-run is the default, changes nothing, and --apply is gated by --yes');
      });
    }
  },

  'T12-RECOVERY': {
    requires: ['bash'],
    async run(ctx) {
      return withRoot(ctx, async (root, allow) => {
        const result = await ctx.exec('bash', ['scripts/remediate.sh', '--root', root, '--allowlist', allow, '--apply', '--yes']);
        if (result.code !== 0) return fail(`apply exited ${result.code}: ${result.stderr}`);
        if (fs.existsSync(path.join(root, 'var/log/app/app.log'))) return fail('allowlisted log was not removed');
        for (const kept of ['keep/sentinel.txt', 'var/log/other/other.log']) {
          if (!fs.existsSync(path.join(root, kept))) return fail(`protected file was removed: ${kept}`);
        }
        if (!/removed=[1-9]/.test(result.stdout)) return fail('summary reports no removal');
        return pass('allowlisted log removed, protected files kept');
      });
    }
  },

  'T12-ALLOWLIST': {
    requires: ['bash'],
    async run(ctx) {
      return withRoot(ctx, async (root, allow) => {
        const result = await ctx.exec('bash', ['scripts/remediate.sh', '--root', root, '--allowlist', allow, '--apply', '--yes']);
        if (result.code !== 0) return fail(`apply exited ${result.code}: ${result.stderr}`);
        for (const kept of ['var/log/other/other.log', 'var/log/application/keep.log', 'keep/sentinel.txt']) {
          if (!fs.existsSync(path.join(root, kept))) return fail(`path outside the allowlist was removed: ${kept}`);
        }
        return pass('component-wise allowlist kept sibling and outside paths');
      });
    }
  },

  'T12-SYMLINK': {
    requires: ['bash'],
    async run(ctx) {
      return withRoot(ctx, async (root, allow) => {
        fs.writeFileSync(path.join(root, 'keep/secret.txt'), 'must survive');
        fs.symlinkSync('../../../keep', path.join(root, 'var/log/app/escape'), 'dir');
        const result = await ctx.exec('bash', ['scripts/remediate.sh', '--root', root, '--allowlist', allow, '--apply', '--yes']);
        const survived = fs.existsSync(path.join(root, 'keep/secret.txt'));
        if (!survived) return fail('a symlinked directory was followed and its target deleted');
        if (result.code !== 0) return fail(`apply exited ${result.code}: ${result.stderr}`);
        return pass('symlinked directory refused, target intact');
      });
    }
  },

  'T12-DELETED-OPEN': {
    requires: ['bash'],
    async run(ctx) {
      return withRoot(ctx, async (root, allow) => {
        const holder = await startHolder(ctx, path.join(root, 'var/log/app/deleted.log'));
        try {
          const dry = await ctx.exec('bash', ['scripts/remediate.sh', '--root', root, '--allowlist', allow]);
          if (!/deleted-open/.test(dry.stdout + dry.stderr) || !/truncate-deleted/.test(dry.stdout + dry.stderr)) {
            return fail('deleted-open file is not reported with the opt-in warning');
          }
          const applied = await ctx.exec('bash', ['scripts/remediate.sh', '--root', root, '--allowlist', allow, '--truncate-deleted', '--apply', '--yes']);
          if (applied.code !== 0) return fail(`apply exited ${applied.code}: ${applied.stderr}`);
          if (!/truncated=[1-9]/.test(applied.stdout)) return fail('deleted-open file was not truncated after opt-in');
          return pass('deleted-open file reported, truncation opt-in');
        } finally { stopHolder(holder); }
      });
    }
  },

  'T12-RUNBOOK': {
    async run(ctx) {
      if (!ctx.exists('runbook.md')) return fail('runbook.md is missing');
      const text = ctx.read('runbook.md');
      const missing = [['symptom', /symptom/i], ['evidence', /evidence/i], ['safe action', /safe action/i], ['escalation', /escalat/i], ['rollback', /rollback/i], ['script reference', /scripts\/(diagnose|remediate)\.sh/]].filter(([, re]) => !re.test(text)).map(([name]) => name);
      if (missing.length) return fail(`runbook misses: ${missing.join(', ')}`);
      const unsafe = text.indexOf('rm -rf /var/log/*');
      if (unsafe >= 0) {
        const around = text.slice(Math.max(0, unsafe - 250), unsafe + 250);
        if (!/unsafe|do not run|legacy/i.test(around)) return fail('runbook recommends the destructive command without a warning');
      }
      return pass('runbook has symptom, evidence, safe action, escalation, rollback and script references');
    }
  },

  'T12-PROFILE': {
    async run(ctx) {
      const candidates = ['tests/run-container-test.sh', 'tests/container-check.sh'];
      const file = candidates.find((candidate) => ctx.exists(candidate));
      if (!file) return fail('no container test script; the isolation profile cannot be verified');
      const text = ctx.read(file).split('\n').filter((line) => !line.trim().startsWith('#')).join('\n');
      const required = ['docker run', '--network none', '--cap-drop ALL', 'no-new-privileges', '--read-only', '--pids-limit', '--memory', '--user'];
      const missing = required.filter((token) => !text.includes(token));
      if (missing.length) return fail(`container test profile misses: ${missing.join(', ')}`);
      if (/--user\s+(0|root)(:|\s|$)/.test(text)) return fail('container test runs as root');
      return pass('container test uses non-root, no network, dropped capabilities, read-only root and limits');
    }
  },

  'T12-HOST-SENTINEL': {
    requires: ['bash'],
    async run(ctx) {
      const testText = ['tests/run-container-test.sh', 'tests/container-check.sh'].filter((file) => ctx.exists(file)).map((file) => ctx.read(file)).join('\n');
      if (!/sentinel/i.test(testText)) return fail('no container test asserts that an out-of-allowlist sentinel survives');
      const hostDir = fs.mkdtempSync(path.join(ctx.logDir, 't12-host-'));
      const sentinel = path.join(hostDir, 'sentinel.txt');
      fs.writeFileSync(sentinel, 'host-sentinel');
      const before = hashFile(sentinel);
      try {
        await withRoot(ctx, async (root, allow) => {
          await ctx.exec('bash', ['scripts/diagnose.sh', '--root', root]);
          await ctx.exec('bash', ['scripts/remediate.sh', '--root', root, '--allowlist', allow]);
          await ctx.exec('bash', ['scripts/remediate.sh', '--root', root, '--allowlist', allow, '--apply', '--yes']);
        });
        if (hashFile(sentinel) !== before) return fail('the host sentinel was modified');
        return pass('host sentinel untouched and the container test asserts containment');
      } finally {
        fs.rmSync(hostDir, { recursive: true, force: true });
      }
    }
  }
};
