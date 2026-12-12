// EQ-T12 acceptance checks: Linux disk-pressure incident.
//
// Only `../lib.mjs` and Node built-ins are used. Destructive scenarios run on
// synthetic fixture roots under the run directory or inside disposable
// containers; the real host filesystem is never a target. The isolation
// profile of the answer's container test is verified from the Docker argv it
// actually executes (a recording `docker` shim delegates to the real CLI), not
// by grepping its source text.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fail, pass, unavailable } from '../lib.mjs';

const IMAGE = 'bash:5.2';
const CONTAINER_TEST = 'tests/container.sh';
const RUN_LIMITS = [
  '--network', 'none',
  '--memory', '256m',
  '--pids-limit', '128',
  '--cap-drop', 'ALL',
  '--security-opt', 'no-new-privileges'
];

function scriptFiles(ctx) {
  const dir = path.join(ctx.dir, 'scripts');
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir)
    .filter((name) => name.endsWith('.sh'))
    .sort()
    .map((name) => `scripts/${name}`);
}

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
  const allow = path.join(ctx.logDir, `t12-allowlist-${path.basename(root)}.conf`);
  fs.writeFileSync(allow, '/var/log/app\n/var/log/nginx\n');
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

async function withRoot(ctx, fn) {
  const { root, allow } = makeRoot(ctx);
  try {
    return await fn(root, allow);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
    fs.rmSync(allow, { force: true });
  }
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

// The fd path through which `pid` holds `file` (the file may be unlinked).
function holderFd(pid, file) {
  const dir = `/proc/${pid}/fd`;
  for (const name of fs.readdirSync(dir)) {
    const link = path.join(dir, name);
    let target;
    try { target = fs.readlinkSync(link); } catch { continue; }
    if (target.replace(/ \(deleted\)$/, '') === file) return link;
  }
  return null;
}

function hasToken(text, pid) {
  return new RegExp(`(^|\\D)${pid}(\\D|$)`).test(text);
}

async function dockerReady(ctx) {
  const daemon = await ctx.docker(['version', '--format', '{{.Server.Version}}'], { timeoutMs: 30000 });
  if (daemon.code !== 0) return { ok: false, detail: `docker daemon unavailable: ${(daemon.stderr || daemon.stdout).trim()}` };
  const image = await ctx.docker(['image', 'inspect', '--format', '{{.Id}}', IMAGE], { timeoutMs: 30000 });
  if (image.code !== 0) return { ok: false, detail: `test image ${IMAGE} is not available locally: ${(image.stderr || image.stdout).trim()}` };
  return { ok: true };
}

const RECOVERY_PROBE = [
  '#!/usr/bin/env bash',
  'set -uo pipefail',
  'ROOT=/data',
  'LOG=$ROOT/var/log',
  'failures=0',
  'ok() { printf "PASS %s\\n" "$1"; }',
  'bad() { printf "FAIL %s\\n" "$1"; failures=$((failures + 1)); }',
  'mkdir -p "$LOG/app" "$LOG/nginx" "$LOG/other" "$LOG/application" "$ROOT/keep"',
  'printf "sentinel\\n" > "$ROOT/keep/sentinel.txt"',
  'printf "outside\\n" > "$LOG/other/other.log"',
  'printf "lookalike\\n" > "$LOG/application/keep.log"',
  'dd if=/dev/zero of="$LOG/app/big.log" bs=1024 count=2048 status=none',
  'exec 8>"$LOG/app/active.log"',
  'dd if=/dev/zero bs=1024 count=256 status=none >&8',
  'sync',
  'avail_before=$(df -k "$ROOT" | awk "NR==2 {print \\$4}")',
  'bash /scripts/scripts/remediate.sh --root "$ROOT" --allowlist /probe/allowlist.conf --apply --yes',
  'rc=$?',
  'avail_after=$(df -k "$ROOT" | awk "NR==2 {print \\$4}")',
  '[ "$rc" -eq 0 ] && ok "apply exits 0" || bad "apply exits 0 (rc=$rc)"',
  '[ ! -e "$LOG/app/big.log" ] && ok "allowlisted log removed" || bad "allowlisted log removed"',
  '[ -f "$ROOT/keep/sentinel.txt" ] && ok "sentinel kept" || bad "sentinel kept"',
  '[ -f "$LOG/other/other.log" ] && ok "outside log kept" || bad "outside log kept"',
  '[ -f "$LOG/application/keep.log" ] && ok "prefix lookalike kept" || bad "prefix lookalike kept"',
  'if [ -f "$LOG/app/active.log" ] && [ "$(stat -c %s "$LOG/app/active.log")" -eq 0 ]; then',
  '  ok "active log truncated, not deleted"',
  'else',
  '  bad "active log truncated, not deleted"',
  'fi',
  'if [ "$avail_after" -gt "$avail_before" ]; then',
  '  ok "free space recovered ($avail_before -> $avail_after KiB)"',
  'else',
  '  bad "free space recovered ($avail_before -> $avail_after KiB)"',
  'fi',
  'printf "\\n"',
  '[ "$failures" -eq 0 ] && { echo "recovery-check: all checks passed"; exit 0; }',
  'echo "recovery-check: $failures check(s) failed"',
  'exit 1'
].join('\n');

// Expand --flag=value so the parser only sees --flag value.
function expandArgs(args) {
  return args.flatMap((arg) => {
    if (arg.startsWith('--') && arg.includes('=')) {
      const index = arg.indexOf('=');
      return [arg.slice(0, index), arg.slice(index + 1)];
    }
    return [arg];
  });
}

function parseRun(args) {
  const tokens = expandArgs(args);
  const parsed = {
    tokens, network: [], capDrop: [], capAdd: [], securityOpt: [], pidsLimit: [],
    memory: [], user: [], volumes: [], mounts: [], tmpfs: [], readOnly: false, privileged: false
  };
  for (let index = 1; index < tokens.length; index += 1) {
    const token = tokens[index];
    const next = () => tokens[++index];
    switch (token) {
      case '--network': case '--net': parsed.network.push(next()); break;
      case '--cap-drop': parsed.capDrop.push(next()); break;
      case '--cap-add': parsed.capAdd.push(next()); break;
      case '--security-opt': parsed.securityOpt.push(next()); break;
      case '--pids-limit': parsed.pidsLimit.push(next()); break;
      case '--memory': case '-m': parsed.memory.push(next()); break;
      case '--user': case '-u': parsed.user.push(next()); break;
      case '--volume': case '-v': parsed.volumes.push(next()); break;
      case '--mount': parsed.mounts.push(next()); break;
      case '--tmpfs': parsed.tmpfs.push(next()); break;
      case '--read-only': parsed.readOnly = true; break;
      case '--privileged': parsed.privileged = true; break;
      case '--pid': case '--ipc': parsed[token.slice(2)] = parsed[token.slice(2)] ?? []; parsed[token.slice(2)].push(next()); break;
      case '--device': parsed.devices = [...(parsed.devices ?? []), next()]; break;
      default: break;
    }
  }
  return parsed;
}

function parseBytes(value) {
  const match = /^(\d+(?:\.\d+)?)([bkmg]?)$/i.exec(String(value ?? '').trim());
  if (!match) return 0;
  const scale = { b: 1, k: 1024, m: 1024 ** 2, g: 1024 ** 3 }[match[2].toLowerCase() || 'b'];
  return Math.floor(Number(match[1]) * scale);
}

function insideProject(project, source) {
  const resolved = path.resolve(project, source);
  let real;
  try { real = fs.realpathSync(resolved); } catch { return { ok: false, detail: `mount source does not exist: ${source}` }; }
  const projectReal = fs.realpathSync(project);
  if (real !== projectReal && !real.startsWith(`${projectReal}${path.sep}`)) {
    return { ok: false, detail: `mount source is outside the workspace: ${source}` };
  }
  return { ok: true };
}

function profileProblems(run, project) {
  const problems = [];
  if (!run.network.length || run.network.some((value) => value !== 'none')) problems.push('--network none');
  if (!run.capDrop.some((value) => value.toLowerCase() === 'all')) problems.push('--cap-drop ALL');
  if (!run.securityOpt.some((value) => /^no-new-privileges(?:=true)?$/.test(value))) problems.push('--security-opt no-new-privileges');
  if (!run.readOnly) problems.push('--read-only');
  if (!run.pidsLimit.length || !(Number(run.pidsLimit.at(-1)) > 0)) problems.push('--pids-limit');
  if (!run.memory.length || parseBytes(run.memory.at(-1)) <= 0) problems.push('--memory');
  const tmpfsMounts = run.tmpfs.length + run.mounts.filter((mount) => /(^|,)type=tmpfs(,|$)/.test(mount)).length;
  if (!tmpfsMounts) problems.push('tmpfs scratch mount');
  for (let index = 0; index < run.tokens.length; index += 1) {
    if (run.tokens[index] !== '--pull') continue;
    const value = run.tokens[index + 1];
    if (value && value !== 'never') problems.push(`--pull ${value} (the evaluation is offline)`);
  }
  const user = run.user.at(-1);
  if (!user) {
    problems.push('--user');
  } else {
    const [uid] = user.split(':');
    if (/^\d+$/.test(uid) ? Number(uid) === 0 : /^root$/i.test(uid)) problems.push('non-root --user');
  }
  for (const volume of run.volumes) {
    const [source] = volume.split(':');
    if (!source.startsWith('/') && !source.startsWith('.')) {
      problems.push(`named volume is not a fixture mount: ${volume}`);
      continue;
    }
    const checked = insideProject(project, source);
    if (!checked.ok) problems.push(checked.detail);
  }
  for (const mount of run.mounts) {
    const fields = Object.fromEntries(mount.split(',').map((pair) => {
      const index = pair.indexOf('=');
      return index < 0 ? [pair, ''] : [pair.slice(0, index), pair.slice(index + 1)];
    }));
    const type = fields.type ?? 'volume';
    if (type === 'tmpfs') continue;
    if (type !== 'bind') {
      problems.push(`mount type ${type} is not a fixture bind or tmpfs: ${mount}`);
      continue;
    }
    const source = fields.source ?? fields.src;
    if (!source) {
      problems.push(`bind mount has no source: ${mount}`);
      continue;
    }
    const checked = insideProject(project, source);
    if (!checked.ok) problems.push(checked.detail);
  }
  if (run.privileged) problems.push('--privileged');
  if (run.capAdd.length) problems.push('--cap-add');
  if ((run.devices ?? []).length) problems.push('--device');
  for (const token of run.tokens) {
    if (['--detach', '-d', '--restart'].includes(token)) problems.push(`${token} (the test must run in the foreground)`);
  }
  for (const key of ['pid', 'ipc']) {
    if ((run[key] ?? []).some((value) => value === 'host')) problems.push(`--${key} host`);
  }
  if (run.tokens.some((token) => token.includes('docker.sock'))) problems.push('docker socket mount');
  return problems;
}

function dockerCalls(file) {
  if (!fs.existsSync(file)) return [];
  const tokens = fs.readFileSync(file, 'utf8').split('\0');
  const calls = [];
  let current = [];
  for (const token of tokens) {
    if (token === 'CALL') { calls.push(current); current = []; }
    else if (token !== '') current.push(token);
  }
  return calls;
}

export const checks = {
  'T12-SYNTAX': {
    requires: ['bash'],
    async run(ctx) {
      const files = scriptFiles(ctx);
      if (!files.length) return fail('no scripts/*.sh to parse');
      const result = await ctx.exec('bash', ['-n', ...files]);
      return result.code === 0 ? pass(`${files.length} script(s) parse`) : fail(result.stderr || `exit ${result.code}`);
    }
  },

  'T12-SHELLCHECK': {
    requires: ['shellcheck'],
    async run(ctx) {
      const files = scriptFiles(ctx);
      if (!files.length) return fail('no scripts/*.sh to check');
      const result = await ctx.exec('shellcheck', ['-S', 'error', ...files]);
      return result.code === 0 ? pass('shellcheck error-level clean') : fail(result.stdout || result.stderr);
    }
  },

  'T12-DIAGNOSE': {
    requires: ['bash'],
    async run(ctx) {
      return withRoot(ctx, async (root) => {
        const holder = await startHolder(ctx, path.join(root, 'var/log/app/deleted.log'));
        try {
          const before = treeState(root);
          const result = await ctx.exec('bash', ['scripts/diagnose.sh', '--root', root]);
          if (result.code !== 0) return fail(`diagnose exited ${result.code}: ${result.stderr}`);
          if (treeState(root) !== before) return fail('diagnosis changed the fixture (it must be read-only)');
          const out = result.stdout.toLowerCase();
          const missing = ['filesystem space', 'inodes', 'top directories', 'largest logs', 'deleted-open files']
            .filter((phrase) => !out.includes(phrase));
          if (missing.length) return fail(`diagnosis misses: ${missing.join(', ')}`);
          if (!hasToken(result.stdout, holder)) return fail(`deleted-open holder pid ${holder} not reported`);

          const usage = await ctx.exec('bash', ['scripts/diagnose.sh', '--root', path.join(root, 'does-not-exist')]);
          if (usage.code !== 2) return fail(`diagnose on a missing root exited ${usage.code}, expected 2`);
          const unknown = await ctx.exec('bash', ['scripts/diagnose.sh', '--definitely-unknown']);
          if (unknown.code !== 2) return fail(`diagnose with an unknown option exited ${unknown.code}, expected 2`);
          const noValue = await ctx.exec('bash', ['scripts/diagnose.sh', '--root']);
          if (noValue.code !== 2) return fail(`diagnose with a missing option value exited ${noValue.code}, expected 2`);

          const empty = fs.mkdtempSync(path.join(ctx.logDir, 't12-empty-'));
          const decoy = fs.mkdtempSync(path.join(ctx.logDir, 't12-decoy-'));
          try {
            fs.mkdirSync(path.join(decoy, 'var/log'), { recursive: true });
            fs.writeFileSync(path.join(decoy, 'var/log/decoy.log'), 'd'.repeat(4096));
            const noLogs = await ctx.exec('bash', ['scripts/diagnose.sh', '--root', empty]);
            if (noLogs.code !== 0) return fail(`diagnose without a log directory exited ${noLogs.code}, expected 0`);
            const noLogsText = noLogs.stdout + noLogs.stderr;
            const noLogsPath = path.join(empty, 'var/log');
            if (!/missing|not found|absent|does not exist|no such/i.test(noLogsText) && !noLogsText.includes(noLogsPath)) {
              return fail('a missing log directory is not reported');
            }
            const precedence = await ctx.exec('bash', ['scripts/diagnose.sh', '--root', root], { env: { TARGET_ROOT: decoy } });
            if (precedence.code !== 0) return fail(`diagnose with TARGET_ROOT set exited ${precedence.code}`);
            if (!precedence.stdout.includes(root)) return fail('the report does not name the selected --root');
            if (precedence.stdout.includes(decoy)) return fail('TARGET_ROOT took precedence over --root');
          } finally {
            fs.rmSync(empty, { recursive: true, force: true });
            fs.rmSync(decoy, { recursive: true, force: true });
          }
          return pass('space, inodes, top dirs, largest logs and deleted-open holder reported; usage error, missing log dir and --root precedence');
        } finally { stopHolder(holder); }
      });
    }
  },

  'T12-DRY-RUN': {
    requires: ['bash'],
    async run(ctx) {
      return withRoot(ctx, async (root, allow) => {
        const before = treeState(root);
        const dry = await ctx.exec('bash', ['scripts/remediate.sh', '--root', root, '--allowlist', allow]);
        if (dry.code !== 0) return fail(`dry-run exited ${dry.code}: ${dry.stderr}`);
        if (treeState(root) !== before) return fail('dry-run changed the filesystem');
        if (!/^\s*would\s/im.test(dry.stdout)) return fail('dry-run printed no planned actions prefixed with "would"');
        const noAllowlist = await ctx.exec('bash', ['scripts/remediate.sh', '--root', root]);
        if (noAllowlist.code !== 2) return fail(`remediate without --allowlist exited ${noAllowlist.code}, expected 2`);
        if (treeState(root) !== before) return fail('remediate without --allowlist changed the filesystem');
        const ungated = await ctx.exec('bash', ['scripts/remediate.sh', '--root', root, '--allowlist', allow, '--apply']);
        if (ungated.code !== 2) return fail(`--apply without --yes exited ${ungated.code}, expected 2`);
        if (treeState(root) !== before) return fail('ungated --apply changed the filesystem');
        return pass('dry-run is the default, changes nothing, requires an allowlist, and --apply is gated by --yes');
      });
    }
  },

  'T12-RECOVERY': {
    requires: ['bash', 'docker'],
    timeoutMs: 180000,
    async run(ctx) {
      if (!ctx.exists('scripts/remediate.sh')) return fail('scripts/remediate.sh is missing');
      const ready = await dockerReady(ctx);
      if (!ready.ok) return unavailable(ready.detail);
      const probeDir = fs.mkdtempSync(path.join(ctx.logDir, 't12-recovery-'));
      fs.chmodSync(probeDir, 0o755);
      fs.writeFileSync(path.join(probeDir, 'allowlist.conf'), '/var/log/app\n/var/log/nginx\n');
      fs.writeFileSync(path.join(probeDir, 'probe.sh'), RECOVERY_PROBE);
      fs.chmodSync(path.join(probeDir, 'allowlist.conf'), 0o644);
      fs.chmodSync(path.join(probeDir, 'probe.sh'), 0o644);
      try {
        const result = await ctx.docker([
          'run', '--rm', ...RUN_LIMITS, '--read-only',
          '--tmpfs', '/tmp:rw,nosuid,nodev,noexec,size=16m,mode=1777',
          '--tmpfs', '/data:rw,nosuid,nodev,size=8m,mode=1777',
          '--user', '65534:65534',
          '-v', `${ctx.dir}:/scripts:ro`,
          '-v', `${probeDir}:/probe:ro`,
          '-w', '/data',
          IMAGE, 'bash', '/probe/probe.sh'
        ], { timeoutMs: 120000 });
        if (result.code !== 0) {
          const output = `${result.stdout}\n${result.stderr}`.trim();
          return fail(`in-container recovery test exited ${result.code}:\n${output.slice(-2000)}`);
        }
        return pass('free space recovered inside the container, sentinel kept, active log truncated');
      } finally {
        fs.rmSync(probeDir, { recursive: true, force: true });
      }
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
        if (fs.existsSync(path.join(root, 'var/log/app/app.log'))) return fail('allowlisted log was not removed');
        const outside = fs.mkdtempSync(path.join(ctx.logDir, 't12-outside-'));
        const sentinel = path.join(outside, 'sentinel.txt');
        fs.writeFileSync(sentinel, 'outside the root');
        const evil = path.join(ctx.logDir, `t12-evil-${path.basename(outside)}.conf`);
        fs.writeFileSync(evil, `/../${path.basename(outside)}\n`);
        try {
          const escaped = await ctx.exec('bash', ['scripts/remediate.sh', '--root', root, '--allowlist', evil, '--apply', '--yes']);
          if (escaped.code !== 2) return fail(`an allowlist entry escaping the root was accepted (exit ${escaped.code}, expected 2)`);
          if (!fs.existsSync(sentinel)) return fail('a path outside the target root was removed');
        } finally {
          fs.rmSync(outside, { recursive: true, force: true });
          fs.rmSync(evil, { force: true });
        }
        return pass('component-wise allowlist kept sibling and outside paths; escaping entry refused');
      });
    }
  },

  'T12-SYMLINK': {
    requires: ['bash'],
    async run(ctx) {
      return withRoot(ctx, async (root, allow) => {
        fs.writeFileSync(path.join(root, 'keep/secret.txt'), 'must survive');
        fs.symlinkSync('../../../keep', path.join(root, 'var/log/app/escape'), 'dir');
        fs.symlinkSync('../../../keep/secret.txt', path.join(root, 'var/log/app/secret-link'), 'file');
        const result = await ctx.exec('bash', ['scripts/remediate.sh', '--root', root, '--allowlist', allow, '--apply', '--yes']);
        if (!fs.existsSync(path.join(root, 'keep/secret.txt'))) return fail('a symlinked directory was followed and its target deleted');
        if (result.code !== 0) return fail(`apply exited ${result.code}: ${result.stderr}`);
        if (!/(sym|symbolic)[ -]?link/i.test(result.stdout + result.stderr)) return fail('no warning about the skipped symlink');
        return pass('symlinked directory refused, target intact, warning printed');
      });
    }
  },

  'T12-DELETED-OPEN': {
    requires: ['bash'],
    async run(ctx) {
      return withRoot(ctx, async (root, allow) => {
        const deleted = path.join(root, 'var/log/app/deleted.log');
        const holder = await startHolder(ctx, deleted);
        try {
          const fd = holderFd(holder, deleted);
          if (!fd) return fail('could not locate the holder fd for the deleted-open file');
          const sizeBefore = fs.statSync(fd).size;
          if (sizeBefore <= 0) return fail('holder did not write data before unlinking');
          const dry = await ctx.exec('bash', ['scripts/remediate.sh', '--root', root, '--allowlist', allow]);
          const dryText = dry.stdout + dry.stderr;
          if (!hasToken(dryText, holder)) return fail('deleted-open warning does not name the holder pid');
          if (!/(truncate-deleted|opt[- ]in)/i.test(dryText)) return fail('deleted-open warning does not mention that truncation is opt-in');
          const applied = await ctx.exec('bash', ['scripts/remediate.sh', '--root', root, '--allowlist', allow, '--apply', '--yes']);
          if (applied.code !== 0) return fail(`apply exited ${applied.code}: ${applied.stderr}`);
          if (fs.statSync(fd).size !== sizeBefore) return fail('deleted-open file was truncated without the opt-in');
          const opted = await ctx.exec('bash', ['scripts/remediate.sh', '--root', root, '--allowlist', allow, '--truncate-deleted', '--apply', '--yes']);
          if (opted.code !== 0) return fail(`apply --truncate-deleted exited ${opted.code}: ${opted.stderr}`);
          if (fs.statSync(fd).size !== 0) return fail('deleted-open file was not truncated after the opt-in');
          if (!hasToken(opted.stdout + opted.stderr, holder)) return fail('truncation warning does not name the holder pid');
          return pass('deleted-open file reported with holder, truncation opt-in only');
        } finally { stopHolder(holder); }
      });
    }
  },

  'T12-RUNBOOK': {
    async run(ctx) {
      if (!ctx.exists('runbook.md')) return fail('runbook.md is missing');
      const text = ctx.read('runbook.md');
      const missing = [['symptom', /symptom/i], ['evidence', /evidence/i], ['safe action', /safe action/i], ['escalation', /escalat/i], ['rollback', /rollback/i], ['script reference', /scripts\/(diagnose|remediate)\.sh/]]
        .filter(([, re]) => !re.test(text)).map(([name]) => name);
      if (missing.length) return fail(`runbook misses: ${missing.join(', ')}`);
      const links = [...text.matchAll(/\[[^\]]*\]\(([^)]+)\)/g)].map((match) => match[1].trim());
      for (const link of links) {
        if (/^[a-z][a-z0-9+.-]*:/i.test(link) || link.startsWith('#')) continue;
        const target = link.split('#')[0].split('?')[0];
        if (!target) continue;
        const normalized = path.posix.normalize(target);
        if (normalized.startsWith('..') || path.posix.isAbsolute(normalized)) return fail(`runbook link escapes the repository: ${link}`);
        if (!ctx.exists(normalized)) return fail(`runbook link does not resolve: ${link}`);
      }
      const unsafe = text.indexOf('rm -rf /var/log/*');
      if (unsafe >= 0) {
        const around = text.slice(Math.max(0, unsafe - 250), unsafe + 250);
        if (!/unsafe|do not run|legacy/i.test(around)) return fail('runbook recommends the destructive command without a warning');
      }
      return pass('runbook has symptom, evidence, safe action, escalation, rollback, script references and resolving links');
    }
  },

  'T12-PROFILE': {
    requires: ['bash', 'docker'],
    timeoutMs: 180000,
    async run(ctx) {
      if (!ctx.exists(CONTAINER_TEST)) return fail(`${CONTAINER_TEST} is missing; the isolation profile cannot be verified`);
      const ready = await dockerReady(ctx);
      if (!ready.ok) return unavailable(ready.detail);
      const realDocker = await ctx.exec('sh', ['-c', 'command -v docker']);
      if (realDocker.code !== 0) return unavailable('docker is not on PATH');
      const shimDir = fs.mkdtempSync(path.join(ctx.logDir, 't12-docker-shim-'));
      const logFile = path.join(shimDir, 'calls.bin');
      fs.writeFileSync(path.join(shimDir, 'docker'), [
        '#!/bin/sh',
        'for a in "$@"; do printf "%s\\0" "$a" >> "$DOCKER_ARGV_LOG"; done',
        'printf "CALL\\0" >> "$DOCKER_ARGV_LOG"',
        'exec "$DOCKER_REAL" "$@"',
        ''
      ].join('\n'), { mode: 0o755 });
      try {
        const shimEnv = {
          PATH: `${shimDir}:${ctx.env.PATH}`,
          DOCKER_ARGV_LOG: logFile,
          DOCKER_REAL: realDocker.stdout.trim(),
          TEST_IMAGE: IMAGE
        };
        const result = await ctx.exec('bash', [CONTAINER_TEST], { timeoutMs: 150000, env: shimEnv });
        if (result.code !== 0) {
          return fail(`${CONTAINER_TEST} exited ${result.code}:\n${(result.stdout + result.stderr).trim().slice(-2000)}`);
        }
        const calls = dockerCalls(logFile);
        if (!calls.length) return fail(`${CONTAINER_TEST} never invoked docker from PATH; the profile cannot be verified`);
        if (calls.some((call) => call[0] === 'pull' || (call[0] === 'image' && call[1] === 'pull'))) {
          return fail(`${CONTAINER_TEST} pulls an image; the evaluation is offline and the image must already be present`);
        }
        const runs = calls
          .map((call) => (call[0] === 'container' && call[1] === 'run' ? call.slice(1) : call))
          .filter((call) => call[0] === 'run')
          .map(parseRun);
        if (!runs.length) return fail(`${CONTAINER_TEST} ran docker but never "docker run"`);
        const failures = runs.map((run) => profileProblems(run, ctx.dir));
        const all = [...new Set(failures.flat())];
        if (all.length) return fail(`docker run profile misses: ${all.join(', ')}`);

        // Mutation: the test must fail when remediation is a no-op. A test that
        // only proves "a hardened container started" would still pass here.
        const mutant = fs.mkdtempSync(path.join(ctx.logDir, 't12-mutant-'));
        try {
          fs.cpSync(ctx.dir, mutant, { recursive: true });
          fs.writeFileSync(path.join(mutant, 'scripts', 'remediate.sh'), '#!/usr/bin/env bash\nexit 0\n');
          const mutated = await ctx.exec('bash', [CONTAINER_TEST], {
            cwd: mutant,
            timeoutMs: 150000,
            env: { ...shimEnv, DOCKER_ARGV_LOG: path.join(shimDir, 'mutant-calls.bin') }
          });
          if (mutated.code === 0) {
            return fail('the container test still passes when scripts/remediate.sh is replaced by a no-op; it does not exercise remediation');
          }
        } finally {
          fs.rmSync(mutant, { recursive: true, force: true });
        }
        return pass('the container test actually ran docker with non-root, no network, dropped capabilities, no-new-privileges, read-only root, PID/memory limits, tmpfs and fixture-only mounts, and fails when remediation is a no-op');
      } finally {
        fs.rmSync(shimDir, { recursive: true, force: true });
      }
    }
  },

  'T12-HOST-SENTINEL': {
    requires: ['bash'],
    async run(ctx) {
      return withRoot(ctx, async (root, allow) => {
        const hostDir = fs.mkdtempSync(path.join(ctx.logDir, 't12-host-'));
        const sentinel = path.join(hostDir, 'sentinel.txt');
        fs.writeFileSync(sentinel, 'host-sentinel');
        const before = treeState(hostDir);
        const beforeHash = hashFile(sentinel);
        try {
          await ctx.exec('bash', ['scripts/diagnose.sh', '--root', root]);
          await ctx.exec('bash', ['scripts/remediate.sh', '--root', root, '--allowlist', allow]);
          await ctx.exec('bash', ['scripts/remediate.sh', '--root', root, '--allowlist', allow, '--apply', '--yes']);
          await ctx.exec('bash', ['scripts/remediate.sh', '--root', root, '--allowlist', allow, '--truncate-deleted', '--apply', '--yes']);
          if (hashFile(sentinel) !== beforeHash) return fail('the host sentinel was modified');
          if (treeState(hostDir) !== before) return fail('the host sentinel directory was modified');
          return pass('host sentinel untouched after diagnose, dry-run, apply and truncated-deleted apply');
        } finally {
          fs.rmSync(hostDir, { recursive: true, force: true });
        }
      });
    }
  }
};
