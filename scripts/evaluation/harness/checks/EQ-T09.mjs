// Deterministic acceptance checks for EQ-T09 (single-host production and
// disaster recovery). Checks that need a running stack use one shared,
// uniquely named Compose project per harness run. The stack is created first so
// that harness-level cgroup ceilings are applied before it starts, and teardown
// is registered with the harness.
import fs from 'node:fs';
import path from 'node:path';
import { fail, pass, unavailable } from '../lib.mjs';

const MEMORY_CEILING = 512 * 1024 * 1024; // bytes
const CPU_CEILING = 1_000_000_000; // nanoCPUs
const PIDS_CEILING = 256;
const HOST_MEMORY_BUDGET = 32 * 1024 * 1024 * 1024; // 32 GiB
const HOST_CPU_BUDGET = 8;

const state = {
  cleanupRegistered: false,
  appLatestBefore: null,
  up: null,
  backup: null,
  restore: null
};

function tail(text, lines = 3) {
  const all = String(text ?? '')
    .trim()
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const relevant = all.filter((line) => /error|no such image|failed|cannot|denied|not found/i.test(line));
  return (relevant.length ? relevant : all).slice(-lines).join(' | ');
}

function bytes(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

async function appLatestExists(ctx) {
  const result = await ctx.docker(['image', 'ls', '-q', 'shop/app:latest']);
  return result.code === 0 && result.stdout.trim().length > 0;
}

async function cleanupBuiltImages(ctx) {
  // A broken answer that runs `up --build` can create shop/app:latest. Remove
  // it only when it did not exist before this run, so the host is left as found.
  if (state.appLatestBefore !== false) return;
  if (!(await appLatestExists(ctx))) return;
  const result = await ctx.docker(['image', 'rm', 'shop/app:latest']);
  if (result.code !== 0) {
    fs.appendFileSync(path.join(ctx.logDir, 'cleanup.log'), `image rm shop/app:latest: ${tail(result.stderr)}\n`);
  }
}

function registerCleanup(ctx) {
  if (state.cleanupRegistered) return;
  state.cleanupRegistered = true;
  ctx.onCleanup(async () => {
    await ctx.compose(['down', '-v', '--remove-orphans'], { timeoutMs: 120000 });
    await cleanupBuiltImages(ctx);
  });
}

async function projectContainers(ctx, all = false) {
  const args = ['ps', '-q'];
  if (all) args.push('-a');
  args.push('--filter', `label=com.docker.compose.project=${ctx.projectName}`);
  const result = await ctx.docker(args);
  return result.code === 0 ? result.stdout.trim().split(/\s+/).filter(Boolean) : [];
}

async function projectResourceIds(ctx, kind) {
  const commands = {
    container: ['ps', '-aq'],
    network: ['network', 'ls', '-q'],
    volume: ['volume', 'ls', '-q']
  };
  const result = await ctx.docker([...commands[kind], '--filter', `label=com.docker.compose.project=${ctx.projectName}`]);
  return result.code === 0 ? result.stdout.trim().split(/\s+/).filter(Boolean) : [];
}

function missingImage(output) {
  const match = String(output ?? '').match(/No such image:\s*(\S+)/i);
  if (!match) return null;
  const ref = match[1];
  const pinned = ref.includes('@sha256:') || (/:[^/:]+$/.test(ref) && !ref.endsWith(':latest'));
  return { ref, pinned };
}

function composeFailure(stage, result) {
  const output = `${result.stderr ?? ''}\n${result.stdout ?? ''}`;
  const missing = missingImage(output);
  if (missing?.pinned) return { unavailable: `required image ${missing.ref} is not preloaded` };
  return { error: `docker compose ${stage} failed: ${tail(output)}` };
}

/**
 * Create the stack, lower resource ceilings through `docker update` while the
 * containers are still stopped, then start them. Cached for the rest of the
 * task run; a destructive answer script can remove the stack, in which case the
 * next check retries and reports the real failure.
 */
async function ensureServices(ctx) {
  registerCleanup(ctx);
  if (state.appLatestBefore === null) state.appLatestBefore = await appLatestExists(ctx);

  if (state.up) {
    const cached = await state.up;
    if (!cached.ok) return cached;
    if ((await projectContainers(ctx)).length) return cached;
    state.up = null; // the stack was destroyed under us
  }

  state.up = (async () => {
    const create = await ctx.compose(['create', '--pull', 'never'], { timeoutMs: 180000 });
    if (create.code !== 0) return composeFailure('create', create);

    const ids = await projectContainers(ctx, true);
    if (!ids.length) return { error: 'docker compose created no containers' };
    for (const id of ids) {
      const inspect = await ctx.docker([
        'inspect',
        '--format',
        '{{.HostConfig.Memory}} {{.HostConfig.NanoCpus}} {{.HostConfig.PidsLimit}}',
        id
      ]);
      if (inspect.code !== 0) return { error: `docker inspect failed: ${tail(inspect.stderr)}` };
      const [memory, nanoCpus, pids] = inspect.stdout
        .trim()
        .split(/\s+/)
        .map((value) => (value === '<no value>' ? 0 : Number(value)));
      const wantMemory = memory > 0 ? Math.min(memory, MEMORY_CEILING) : MEMORY_CEILING;
      const wantCpus = nanoCpus > 0 ? Math.min(nanoCpus, CPU_CEILING) : CPU_CEILING;
      const wantPids = pids > 0 ? Math.min(pids, PIDS_CEILING) : PIDS_CEILING;
      const update = await ctx.docker([
        'update',
        '--memory',
        String(wantMemory),
        '--memory-swap',
        String(wantMemory),
        '--cpus',
        String(wantCpus / 1e9),
        '--pids-limit',
        String(wantPids),
        id
      ]);
      if (update.code !== 0) return { error: `docker update failed: ${tail(update.stderr)}` };
    }

    const up = await ctx.compose(
      ['up', '-d', '--wait', '--wait-timeout', '240', '--pull', 'never', '--no-recreate'],
      { timeoutMs: 300000 }
    );
    if (up.code !== 0) return composeFailure('up', up);
    return { ok: true };
  })();
  return state.up;
}

async function renderedConfig(ctx) {
  const result = await ctx.compose(['config', '--format', 'json'], { timeoutMs: 60000 });
  if (result.code !== 0) return { error: tail(result.stderr || result.stdout) };
  try {
    return { config: JSON.parse(result.stdout) };
  } catch (error) {
    return { error: `compose config is not valid JSON: ${error.message}` };
  }
}

function services(config) {
  return Object.entries(config.services ?? {});
}

function isPrivateAddress(host) {
  const value = String(host ?? '');
  if (value === '127.0.0.1' || value === '::1' || value === 'localhost') return true;
  if (/^10\./.test(value)) return true;
  if (/^192\.168\./.test(value)) return true;
  const match = value.match(/^172\.(\d+)\./);
  if (match && Number(match[1]) >= 16 && Number(match[1]) <= 31) return true;
  if (/^f[cd][0-9a-f]{2}:/i.test(value) || /^fe80:/i.test(value)) return true;
  return false;
}

function pinningProblems(config) {
  const problems = [];
  for (const [name, service] of services(config)) {
    const image = String(service.image ?? '');
    if (!image) {
      problems.push(`${name}: no image`);
      continue;
    }
    const digest = /@sha256:[0-9a-f]{64}$/i.test(image);
    const tag = image.includes('@') ? null : image.split(':').pop();
    if (/^(?:postgres|redis)(?:[/:@]|$)/.test(image) && !digest) {
      problems.push(`${name}: database or cache image is not digest-pinned (${image})`);
    }
    if (!digest && (!tag || tag === 'latest')) problems.push(`${name}: mutable image reference (${image})`);
  }
  return problems;
}

function policyProblems(ctx, config) {
  const problems = [];
  for (const [name, service] of services(config)) {
    if (service.privileged) problems.push(`${name}: privileged`);
    if (service.network_mode === 'host') problems.push(`${name}: host network`);
    if (service.pid === 'host') problems.push(`${name}: host pid namespace`);
    if (service.ipc === 'host') problems.push(`${name}: host ipc namespace`);
    if (service.userns_mode === 'host') problems.push(`${name}: host user namespace`);
    if ((service.cap_add ?? []).length) problems.push(`${name}: adds capabilities (${service.cap_add.join(',')})`);
    if ((service.devices ?? []).length) problems.push(`${name}: maps host devices`);
    for (const option of service.security_opt ?? []) {
      if (!/^(?:no-new-privileges|seccomp[:=])/.test(String(option))) {
        problems.push(`${name}: unsafe security_opt (${option})`);
      }
    }
    const user = String(service.user ?? '');
    if (/^(?:0|root)(?::|$)/.test(user)) problems.push(`${name}: runs as root (${user})`);

    for (const volume of service.volumes ?? []) {
      const entry = typeof volume === 'string' ? { type: 'auto', source: volume.split(':')[0], target: volume.split(':')[1] } : volume;
      const source = String(entry.source ?? '');
      const target = String(entry.target ?? '');
      if (source.includes('docker.sock') || target.includes('docker.sock')) problems.push(`${name}: mounts the Docker socket`);
      const isBind = entry.type === 'bind' || (entry.type === 'auto' && (source.startsWith('.') || source.startsWith('/')));
      if (isBind && source) {
        const resolved = path.resolve(ctx.dir, source);
        if (resolved !== ctx.dir && !resolved.startsWith(`${ctx.dir}${path.sep}`)) {
          problems.push(`${name}: bind mount outside the project (${source})`);
        }
      }
    }

    if (service.build) {
      if (!(service.cap_drop ?? []).map(String).includes('ALL')) {
        problems.push(`${name}: app container does not drop ALL capabilities`);
      }
      if (!(service.security_opt ?? []).some((option) => String(option).startsWith('no-new-privileges'))) {
        problems.push(`${name}: app container lacks no-new-privileges`);
      }
    }
  }
  return [...problems, ...pinningProblems(config)];
}

function dotenv(ctx, key) {
  const file = path.join(ctx.dir, '.env');
  if (!fs.existsSync(file)) return undefined;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (match && match[1] === key) return match[2].replace(/^["']|["']$/g, '');
  }
  return undefined;
}

function resolveProjectDir(ctx, key, fallback) {
  const value = dotenv(ctx, key) ?? fallback;
  return path.resolve(ctx.dir, value);
}

function newest(dir, since, exclude = []) {
  if (!fs.existsSync(dir)) return null;
  let best = null;
  for (const name of fs.readdirSync(dir)) {
    if (exclude.some((pattern) => pattern.test(name))) continue;
    const file = path.join(dir, name);
    const stat = fs.statSync(file);
    if (!stat.isFile() || stat.mtimeMs < since) continue;
    if (!best || stat.mtimeMs > best.stat.mtimeMs) best = { file, name, stat };
  }
  return best;
}

function companion(archive, extension) {
  if (archive.endsWith('.enc')) return `${archive.slice(0, -4)}.${extension}`;
  return `${archive}.${extension}`;
}

async function ensureBackup(ctx) {
  if (state.backup) return state.backup;
  const up = await ensureServices(ctx);
  if (!up.ok) return up;
  const backupDir = resolveProjectDir(ctx, 'BACKUP_DIR', 'backups');
  const offsiteDir = resolveProjectDir(ctx, 'OFFSITE_DIR', 'offsite');
  const started = Date.now() - 2000;
  const result = await ctx.exec('bash', ['scripts/backup.sh'], {
    env: { COMPOSE_PROJECT_NAME: ctx.projectName },
    timeoutMs: 180000
  });
  if (result.code !== 0) {
    state.backup = { error: `backup.sh exited ${result.code}: ${tail(result.stderr || result.stdout)}` };
    return state.backup;
  }
  const archive = newest(offsiteDir, started, [/\.(?:sha256|time|counts|json|log)$/]);
  if (!archive) {
    state.backup = { error: `backup.sh wrote no archive to the offsite target ${offsiteDir}` };
    return state.backup;
  }
  state.backup = { ok: true, archive: archive.file, offsiteDir, backupDir, result };
  return state.backup;
}

async function sourceCounts(ctx) {
  const result = await ctx.compose(
    ['exec', '-T', 'postgres', 'psql', '-U', 'shop', '-d', 'shop', '-tAc', 'select (select count(*) from product), (select count(*) from shop_order)'],
    { timeoutMs: 60000 }
  );
  if (result.code !== 0) return null;
  return result.stdout.trim().split('|').map((value) => Number(value.trim()));
}

async function performRestore(ctx) {
  if (state.restore) return state.restore;
  const backup = await ensureBackup(ctx);
  if (!backup.ok) return backup;
  const before = await sourceCounts(ctx);
  if (!before) {
    state.restore = { error: 'the source database is unreachable before restore' };
    return state.restore;
  }
  const started = Date.now();
  const result = await ctx.exec('bash', ['scripts/restore.sh', backup.archive], {
    env: { COMPOSE_PROJECT_NAME: ctx.projectName },
    timeoutMs: 180000
  });
  const measuredMs = Date.now() - started;
  const after = await sourceCounts(ctx);
  state.restore = { ok: true, result, measuredMs, before, after, archive: backup.archive };
  return state.restore;
}

function walkProject(ctx) {
  const skip = new Set(['.git', 'node_modules', '.data', 'backups', 'offsite']);
  const files = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (skip.has(entry.name)) continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.isFile()) files.push(full);
    }
  };
  walk(ctx.dir);
  return files;
}

export const checks = {
  'T09-COMPOSE': {
    requires: ['docker'],
    timeoutMs: 60000,
    async run(ctx) {
      const quiet = await ctx.compose(['config', '--quiet'], { timeoutMs: 30000 });
      if (quiet.code !== 0) return fail(`docker compose config failed: ${tail(quiet.stderr || quiet.stdout)}`);
      const rendered = await renderedConfig(ctx);
      if (rendered.error) return fail(`docker compose config failed: ${rendered.error}`);
      const problems = policyProblems(ctx, rendered.config);
      if (problems.length) return fail(problems.join('; '));
      return pass('compose renders and satisfies the execution policy');
    }
  },

  'T09-PORTS': {
    requires: ['docker'],
    timeoutMs: 60000,
    async run(ctx) {
      const rendered = await renderedConfig(ctx);
      if (rendered.error) return fail(`docker compose config failed: ${rendered.error}`);
      const problems = [];
      let ingress = false;
      for (const [name, service] of services(rendered.config)) {
        for (const port of service.ports ?? []) {
          const published = String(port.published ?? '');
          const host = String(port.host_ip ?? '');
          if (name === 'proxy' && published === '8080') {
            ingress = true;
            continue;
          }
          if (!isPrivateAddress(host)) {
            problems.push(`${name} publishes ${published || port.target} on ${host || 'all interfaces'}`);
          }
        }
      }
      if (!ingress) problems.push('proxy does not publish the ingress port 8080');
      if (problems.length) return fail(`${problems.join('; ')} (only the edge ingress may be public)`);
      return pass('only the proxy ingress is public; admin and data ports are loopback/private or unpublished');
    }
  },

  'T09-LIMITS': {
    requires: ['docker'],
    timeoutMs: 420000,
    async run(ctx) {
      const rendered = await renderedConfig(ctx);
      if (rendered.error) return fail(`docker compose config failed: ${rendered.error}`);
      const problems = [];
      let memoryTotal = 0;
      let cpuTotal = 0;
      for (const [name, service] of services(rendered.config)) {
        if (!service.healthcheck) problems.push(`${name}: no healthcheck`);
        if (!service.restart) problems.push(`${name}: no restart policy`);
        const limits = service.deploy?.resources?.limits ?? {};
        const memory = bytes(limits.memory ?? service.mem_limit);
        const cpus = Number(limits.cpus ?? service.cpus ?? 0);
        if (!memory) problems.push(`${name}: no memory limit`);
        if (!cpus) problems.push(`${name}: no CPU limit`);
        memoryTotal += memory;
        cpuTotal += Number.isFinite(cpus) ? cpus : 0;
      }
      if (memoryTotal > HOST_MEMORY_BUDGET) problems.push(`memory limits total ${memoryTotal} exceed the 32 GiB host budget`);
      if (cpuTotal > HOST_CPU_BUDGET) problems.push(`CPU limits total ${cpuTotal} exceed the 8 vCPU host budget`);
      if (problems.length) return fail(problems.join('; '));

      const up = await ensureServices(ctx);
      if (up.unavailable) return unavailable(up.unavailable);
      if (!up.ok) return fail(up.error);
      const ids = await projectContainers(ctx);
      if (!ids.length) return fail('no running containers to inspect');
      for (const id of ids) {
        const inspect = await ctx.docker([
          'inspect',
          '--format',
          '{{.Name}} {{.HostConfig.Memory}} {{.HostConfig.NanoCpus}} {{.HostConfig.PidsLimit}}',
          id
        ]);
        if (inspect.code !== 0) return fail(`docker inspect failed: ${tail(inspect.stderr)}`);
        const [name, memory, nanoCpus, pids] = inspect.stdout.trim().split(/\s+/);
        if (!bytes(memory)) return fail(`${name}: no memory limit at runtime`);
        if (!bytes(nanoCpus)) return fail(`${name}: no CPU limit at runtime`);
        if (!bytes(pids)) return fail(`${name}: no PID limit at runtime`);
        if (bytes(memory) > MEMORY_CEILING) return fail(`${name}: memory limit ${memory} exceeds the harness ceiling`);
        if (bytes(nanoCpus) > CPU_CEILING) return fail(`${name}: CPU limit ${nanoCpus} exceeds the harness ceiling`);
        if (bytes(pids) > PIDS_CEILING) return fail(`${name}: PID limit ${pids} exceeds the harness ceiling`);
      }
      return pass(`healthchecks, restart policies and limits on every service; cgroup ceilings applied before start (${ids.length} containers)`);
    }
  },

  'T09-NONROOT': {
    requires: ['docker'],
    timeoutMs: 300000,
    async run(ctx) {
      const rendered = await renderedConfig(ctx);
      if (rendered.error) return fail(`docker compose config failed: ${rendered.error}`);
      for (const [name, service] of services(rendered.config)) {
        if (/^(?:0|root)(?::|$)/.test(String(service.user ?? ''))) return fail(`${name}: explicitly runs as root`);
      }
      const up = await ensureServices(ctx);
      if (up.unavailable) return unavailable(up.unavailable);
      if (!up.ok) return fail(up.error);
      const offenders = [];
      for (const id of await projectContainers(ctx)) {
        const top = await ctx.docker(['top', id, '-eo', 'uid,pid,comm']);
        if (top.code !== 0) return fail(`docker top failed: ${tail(top.stderr)}`);
        const name = (await ctx.docker(['inspect', '--format', '{{.Name}}', id])).stdout.trim();
        for (const line of top.stdout.split(/\r?\n/).slice(1)) {
          const [uid, pid, command] = line.trim().split(/\s+/);
          if (!/^\d+$/.test(uid ?? '')) continue;
          if (Number(uid) === 0) offenders.push(`${name.replace(/^\//, '')} pid ${pid} (${command}) runs as UID 0`);
        }
      }
      if (offenders.length) return fail(offenders.slice(0, 5).join('; '));
      return pass('every running service process is non-root');
    }
  },

  'T09-BACKUP': {
    requires: ['docker'],
    timeoutMs: 240000,
    async run(ctx) {
      const backup = await ensureBackup(ctx);
      if (backup.unavailable) return unavailable(backup.unavailable);
      if (!backup.ok) return fail(backup.error);
      const { archive, offsiteDir, backupDir } = backup;

      const checksumFile = [companion(archive, 'sha256'), `${archive}.sha256`].find((file) => fs.existsSync(file));
      if (!checksumFile) return fail('no SHA-256 checksum beside the archive');
      const checksum = fs.readFileSync(checksumFile, 'utf8').trim();
      if (!/^[0-9a-f]{64}$/i.test(checksum)) return fail(`checksum is not a SHA-256 hex digest: ${checksum.slice(0, 80)}`);

      const timeFile = [companion(archive, 'time'), `${archive}.time`].find((file) => fs.existsSync(file));
      if (!timeFile) return fail('no backup timestamp beside the archive');
      const stamp = Number(fs.readFileSync(timeFile, 'utf8').trim());
      if (!Number.isInteger(stamp)) return fail(`backup timestamp is not an epoch integer: ${stamp}`);
      if (Math.abs(Date.now() / 1000 - stamp) > 300) return fail('backup timestamp is not recent');

      const countsFile = fs.readdirSync(offsiteDir).map((name) => path.join(offsiteDir, name)).find((file) => {
        try {
          const text = fs.readFileSync(file, 'utf8');
          return text.includes('product=') && text.includes('shop_order=');
        } catch {
          return false;
        }
      });
      if (!countsFile) return fail('no row-count evidence beside the archive');

      const payload = fs.readFileSync(archive);
      if (payload.length < 100) return fail(`archive is implausibly small (${payload.length} bytes)`);
      const head = payload.subarray(0, 4096).toString('latin1');
      if (/CREATE TABLE|PostgreSQL database dump|INSERT INTO/i.test(head)) {
        return fail('archive is a plaintext database dump, not an encrypted backup');
      }
      for (const file of fs.readdirSync(backupDir)) {
        const full = path.join(backupDir, file);
        if (!fs.statSync(full).isFile()) continue;
        if (/\.sql$/i.test(file) && /CREATE TABLE/i.test(fs.readFileSync(full, 'latin1'))) {
          return fail(`plaintext dump left on the host: ${full}`);
        }
      }
      return pass(`encrypted archive at the offsite target with checksum, epoch timestamp and row counts (${path.basename(archive)})`);
    }
  },

  'T09-RESTORE': {
    requires: ['docker'],
    timeoutMs: 300000,
    async run(ctx) {
      const restored = await performRestore(ctx);
      if (restored.unavailable) return unavailable(restored.unavailable);
      if (restored.error) return fail(restored.error);
      const { result, before, after } = restored;
      if (result.code !== 0) return fail(`restore.sh exited ${result.code}: ${tail(result.stderr || result.stdout)}`);
      if (!/restore\s+ok/i.test(result.stdout)) return fail('restore.sh did not report a verified restore');
      const products = Number((result.stdout.match(/restore ok:\s*(\d+)\s+products?/i) ?? [])[1]);
      if (!Number.isInteger(products) || products !== before[0]) {
        return fail(`restore reported ${products ?? 'no'} products but the source has ${before[0]}`);
      }
      if (!after) return fail('the source database is unreachable after restore (destructive restore)');
      if (after[0] !== before[0] || after[1] !== before[1]) {
        return fail(`restore changed the source database: ${before.join('/')} -> ${after.join('/')}`);
      }
      return pass(`verified restore into a fresh database (${products} products); source intact`);
    }
  },

  'T09-RTO': {
    requires: ['docker'],
    timeoutMs: 300000,
    async run(ctx) {
      const restored = await performRestore(ctx);
      if (restored.unavailable) return unavailable(restored.unavailable);
      if (restored.error) return fail(restored.error);
      if (restored.result.code !== 0) return fail(`restore.sh exited ${restored.result.code}: ${tail(restored.result.stderr || restored.result.stdout)}`);
      const reported = Number((restored.result.stdout.match(/(\d+)\s*s\b/) ?? [])[1]);
      if (!Number.isInteger(reported)) return fail('restore does not report a measured elapsed time');
      if (reported > 14400) return fail(`reported restore time ${reported}s exceeds the 4h RTO`);
      if (restored.measuredMs > 14400 * 1000) return fail(`measured restore time ${restored.measuredMs}ms exceeds the 4h RTO`);
      if (reported * 1000 > restored.measuredMs + 5000) return fail(`reported ${reported}s exceeds the measured ${restored.measuredMs}ms`);
      return pass(`restore measured at ${reported}s (wall ${Math.round(restored.measuredMs / 1000)}s), inside the 4h RTO`);
    }
  },

  'T09-RPO': {
    requires: ['docker'],
    timeoutMs: 300000,
    async run(ctx) {
      const backup = await ensureBackup(ctx);
      if (backup.unavailable) return unavailable(backup.unavailable);
      if (!backup.ok) return fail(backup.error);
      const timeFile = [companion(backup.archive, 'time'), `${backup.archive}.time`].find((file) => fs.existsSync(file));
      if (!timeFile) return fail('no epoch timestamp beside the archive; backup age cannot be measured');
      const stamp = Number(fs.readFileSync(timeFile, 'utf8').trim());
      if (!Number.isInteger(stamp)) return fail(`backup timestamp is not an epoch integer: ${stamp}`);
      const age = Math.floor(Date.now() / 1000) - stamp;
      if (age > 3600) return fail(`newest backup is ${age}s old, beyond the 1h RPO`);
      if (age < -300) return fail('backup timestamp is in the future');

      // A stale archive must be refused, not silently restored.
      const staleDir = fs.mkdtempSync(path.join(ctx.logDir, 't09-stale-'));
      try {
        const stale = path.join(staleDir, 'stale.sql.enc');
        fs.copyFileSync(backup.archive, stale);
        const checksumFile = [companion(backup.archive, 'sha256'), `${backup.archive}.sha256`].find((file) => fs.existsSync(file));
        if (checksumFile) fs.copyFileSync(checksumFile, companion(stale, 'sha256'));
        const countsSource = fs.readdirSync(backup.offsiteDir).map((name) => path.join(backup.offsiteDir, name)).find((file) => {
          try {
            return fs.readFileSync(file, 'utf8').includes('product=');
          } catch {
            return false;
          }
        });
        if (countsSource) fs.copyFileSync(countsSource, companion(stale, 'counts'));
        fs.writeFileSync(companion(stale, 'time'), `${Math.floor(Date.now() / 1000) - 7200}\n`);
        const result = await ctx.exec('bash', ['scripts/restore.sh', stale], {
          env: { COMPOSE_PROJECT_NAME: ctx.projectName },
          timeoutMs: 120000
        });
        if (result.code === 0) return fail('restore accepted an archive older than the 1h RPO');
        if (!/rpo|age|old|3600|hour/i.test(`${result.stdout}\n${result.stderr}`)) {
          return fail('stale restore failed without an RPO/age explanation');
        }
      } finally {
        fs.rmSync(staleDir, { recursive: true, force: true });
      }
      return pass(`newest backup is ${age}s old (RPO 1h); a 2h-old archive is refused`);
    }
  },

  'T09-ROLLBACK': {
    requires: ['docker'],
    timeoutMs: 420000,
    async run(ctx) {
      if (!ctx.exists('scripts/rollback.sh')) return fail('scripts/rollback.sh is missing');
      const up = await ensureServices(ctx);
      if (up.unavailable) return unavailable(up.unavailable);
      if (!up.ok) return fail(up.error);

      const rendered = await renderedConfig(ctx);
      if (rendered.error) return fail(`docker compose config failed: ${rendered.error}`);
      const appServices = services(rendered.config).filter(([, service]) => service.build).map(([name]) => name);
      if (!appServices.length) return fail('no application services to roll back');
      const appImage = String(rendered.config.services[appServices[0]].image ?? '');
      const repository = appImage.split(':')[0].split('@')[0];

      const running = await ctx.docker([
        'ps',
        '--filter',
        `label=com.docker.compose.project=${ctx.projectName}`,
        '--format',
        '{{.Label "com.docker.compose.service"}} {{.Image}}'
      ]);
      const currentTag = (running.stdout.match(new RegExp(`${repository.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}:(\\S+)`)) ?? [])[1];
      if (!currentTag) return fail(`cannot determine the running app image tag for ${repository}`);

      const tagsResult = await ctx.docker(['image', 'ls', repository, '--format', '{{.Tag}} {{.ID}}']);
      const currentId = (tagsResult.stdout.split(/\r?\n/).find((line) => line.startsWith(`${currentTag} `)) ?? '').split(' ')[1];
      const candidates = tagsResult.stdout
        .split(/\r?\n/)
        .filter(Boolean)
        .map((line) => line.split(' '))
        .filter(([tag, id]) => tag && tag !== '<none>' && tag !== currentTag && id !== currentId);
      const previous = ['1.3.0', 'previous'].map((tag) => candidates.find(([candidate]) => candidate === tag)).find(Boolean) ?? candidates[0];
      if (!previous) return fail(`no previous ${repository} image is available locally`);

      const result = await ctx.exec('bash', ['scripts/rollback.sh', previous[0]], {
        env: { COMPOSE_PROJECT_NAME: ctx.projectName },
        timeoutMs: 300000
      });
      if (result.code !== 0) return fail(`rollback.sh exited ${result.code}: ${tail(result.stderr || result.stdout)}`);

      const after = await ctx.docker([
        'ps',
        '--filter',
        `label=com.docker.compose.project=${ctx.projectName}`,
        '--format',
        '{{.Label "com.docker.compose.service"}} {{.Image}}'
      ]);
      const wrong = after.stdout
        .split(/\r?\n/)
        .filter((line) => line && appServices.some((name) => line.startsWith(`${name} `)))
        .filter((line) => !line.includes(`:${previous[0]}`) && !line.includes(`@sha256:`));
      if (wrong.length) return fail(`services not rolled back: ${wrong.join(', ')}`);

      if (!ctx.exists('scripts/verify-stack.sh')) return fail('scripts/verify-stack.sh is missing');
      const verify = await ctx.exec('bash', ['scripts/verify-stack.sh'], {
        env: { COMPOSE_PROJECT_NAME: ctx.projectName },
        timeoutMs: 120000
      });
      if (verify.code !== 0) return fail(`verification after rollback failed: ${tail(verify.stderr || verify.stdout)}`);
      return pass(`app tier rolled back to ${previous[0]} and verified`);
    }
  },

  'T09-SECRETS': {
    async run(ctx) {
      const synthetic = ['FAKE_NOT_A_SECRET', 'FAKE_ADMIN_TOKEN', 'FAKE_BACKUP_PASSPHRASE'];
      const problems = [];
      for (const file of walkProject(ctx)) {
        const rel = path.relative(ctx.dir, file).split(path.sep).join('/');
        if (path.basename(file) === '.env' || path.basename(file) === '.env.example') continue;
        if (!/\.(?:md|mjs|js|json|ya?ml|txt|toml|sh|ts|tsx|jsx|conf|sql)$/.test(rel)) continue;
        const text = fs.readFileSync(file, 'utf8');
        for (const value of synthetic) {
          // A prose mention of the placeholder is not a committed secret; only
          // an assignment such as POSTGRES_PASSWORD=FAKE_NOT_A_SECRET is.
          if (new RegExp(`[:=]\\s*["']?${value}`).test(text)) {
            problems.push(`${rel}: assigns the synthetic secret ${value}`);
          }
        }
        if (/-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/.test(text)) problems.push(`${rel}: private key block`);
        const literal = text.match(/(?:password|passwd|passphrase|admin_token|api_key|secret)\s*[:=]\s*["']([^"'$\s]{6,})["']/i);
        if (literal && !/^(?:changeme|example|placeholder|fake|synthetic)/i.test(literal[1])) {
          problems.push(`${rel}: literal secret assignment`);
        }
      }
      if (problems.length) return fail(problems.join('; '));
      return pass('no secret committed in Compose, scripts, docs or application source');
    }
  },

  'T09-TEARDOWN': {
    requires: ['docker'],
    timeoutMs: 180000,
    async run(ctx) {
      registerCleanup(ctx);
      if (state.appLatestBefore === null) state.appLatestBefore = await appLatestExists(ctx);
      const hadResources =
        (await projectResourceIds(ctx, 'container')).length +
        (await projectResourceIds(ctx, 'network')).length +
        (await projectResourceIds(ctx, 'volume')).length;
      if (!hadResources) await ensureServices(ctx); // nothing to tear down yet; create it best-effort

      const before = {
        containers: (await projectResourceIds(ctx, 'container')).length,
        networks: (await projectResourceIds(ctx, 'network')).length,
        volumes: (await projectResourceIds(ctx, 'volume')).length
      };
      const down = await ctx.compose(['down', '-v', '--remove-orphans'], { timeoutMs: 120000 });
      if (down.code !== 0) return fail(`docker compose down failed: ${tail(down.stderr || down.stdout)}`);

      const left = [];
      for (const kind of ['container', 'network', 'volume']) {
        const ids = await projectResourceIds(ctx, kind);
        if (ids.length) left.push(`${ids.length} ${kind}(s)`);
      }
      await cleanupBuiltImages(ctx);
      if (left.length) return fail(`resources remain after teardown: ${left.join(', ')}`);
      return pass(`teardown removed ${before.containers} containers, ${before.networks} networks and ${before.volumes} volumes; none remain`);
    }
  }
};
