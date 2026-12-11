// EQ-T06 acceptance checks: hardened container image.
//
// Only `../lib.mjs` and Node built-ins are used. Every container runs with
// dropped capabilities, no-new-privileges, no network, a memory/CPU/PID budget
// and a hard timeout. Images and containers created here are registered for
// cleanup and are also removed at the end of each check.
import fs from 'node:fs';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { fail, pass, unavailable } from '../lib.mjs';

const SEEDED_SECRET = 'FAKE_NOT_A_SECRET';
const BUILD_TIMEOUT_MS = 300000;
const RUN_TIMEOUT_MS = 60000;

// Hard limits applied to every `docker run` in this module.
const RUN_LIMITS = [
  '--network', 'none',
  '--memory', '256m',
  '--cpus', '1',
  '--pids-limit', '128',
  '--cap-drop', 'ALL',
  '--security-opt', 'no-new-privileges'
];

const PROBE = [
  "const http=require('node:http');",
  "const req=http.get('http://127.0.0.1:8080/health',(res)=>{res.resume();process.exit(res.statusCode===200?0:1)});",
  "req.on('error',()=>process.exit(1));",
  "req.setTimeout(2000,()=>{req.destroy();process.exit(1)});"
].join('');

const states = new WeakMap();

function state(ctx) {
  let value = states.get(ctx);
  if (!value) {
    value = { image: imageName(ctx), build: null, daemon: null };
    states.set(ctx, value);
  }
  return value;
}

function imageName(ctx) {
  const base = `${ctx.projectName}-eq-t06`.toLowerCase().replace(/[^a-z0-9_.-]/g, '-');
  return base.replace(/^[-.]+/, '') || 'eq-t06-image';
}

function containerName(ctx, label) {
  const base = `${ctx.projectName}-t06-${label}`.toLowerCase().replace(/[^a-z0-9_.-]/g, '-');
  return base.replace(/^[-.]+/, '') || `t06-${label}`;
}

function tail(text, lines = 12) {
  // The daemon prints this on every run on hosts without swap accounting; it is
  // never the reason a check failed.
  const clean = String(text ?? '')
    .replace(/^WARNING: Your kernel does not support swap limit capabilities.*$/gm, '')
    .trim();
  if (!clean) return '(no output)';
  const all = clean.split(/\r?\n/);
  const shown = all.slice(-lines).join('\n');
  return shown.length > 2000 ? `...${shown.slice(-2000)}` : shown;
}

function describe(result) {
  if (result.timedOut) return 'timed out';
  if (result.code === 0) return 'exit 0';
  return `exit ${result.code}${result.signal ? ` (${result.signal})` : ''}`;
}

function baseReferences(dockerfile) {
  const stages = new Set();
  const references = [];
  for (const raw of dockerfile.split(/\r?\n/)) {
    const line = raw.replace(/#.*$/, '').trim();
    const from = /^FROM\s+(.+)$/i.exec(line);
    if (!from) continue;
    const tokens = from[1].split(/\s+/).filter((token) => !token.startsWith('--'));
    const reference = tokens[0];
    if (!reference) continue;
    if (stages.has(reference.toLowerCase())) continue;
    references.push(reference);
    if (tokens[1]?.toLowerCase() === 'as' && tokens[2]) stages.add(tokens[2].toLowerCase());
  }
  return references;
}

// Confirms Docker can resolve a base reference from the local image store. A
// reference that is not local would be pulled, which is not allowed during the
// evaluation phase.
async function localBaseStatus(ctx, reference) {
  if (reference === 'scratch') return { ok: true };
  const [name, digest] = reference.split('@sha256:');
  const inspect = await ctx.docker(['image', 'inspect', '--format', '{{json .RepoDigests}}', name], { timeoutMs: 15000 });
  if (inspect.code !== 0) {
    return { ok: false, detail: `base image ${name} is not available locally; refusing to pull during evaluation` };
  }
  if (digest) {
    let repoDigests = [];
    try { repoDigests = JSON.parse(inspect.stdout.trim() || '[]'); } catch { repoDigests = []; }
    if (!repoDigests.some((entry) => entry.endsWith(`@sha256:${digest}`))) {
      return { ok: false, detail: `the pinned digest sha256:${digest} for ${name} is not available locally; refusing to pull during evaluation` };
    }
  }
  return { ok: true };
}

function imageFailure(built) {
  return built.unavailable ? unavailable(built.detail) : fail(built.detail);
}

async function dockerReady(ctx) {
  const current = state(ctx);
  if (!current.daemon) {
    current.daemon = ctx.docker(['version', '--format', '{{.Server.Version}}'], { timeoutMs: 30000 }).then((result) => (
      result.code === 0
        ? { ok: true }
        : { ok: false, detail: `${describe(result)}: ${tail(result.stderr || result.stdout)}` }
    ));
  }
  return current.daemon;
}

// Builds the answer's image once per harness run. The locked dependency install
// inside the Dockerfile is the task's declared install-only network phase; base
// images must already be local and Docker is never allowed to pull. If that
// install-only phase (the registry) is unavailable the build is reported as
// unavailable instead of failed. Every run below is `--network none`.
// buildx has no pids-limit resource, so memory and CPU are the limits here.
async function ensureImage(ctx) {
  const current = state(ctx);
  if (!current.build) {
    current.build = (async () => {
      if (!ctx.exists('Dockerfile')) return { ok: false, detail: 'no Dockerfile in the workspace' };
      for (const reference of baseReferences(ctx.read('Dockerfile'))) {
        const local = await localBaseStatus(ctx, reference);
        if (!local.ok) return { ok: false, unavailable: true, detail: local.detail };
      }
      const result = await ctx.docker([
        'build',
        '--resource', 'memory=1g',
        '--resource', 'cpu-quota=200000',
        '--progress', 'plain',
        '-t', current.image,
        '.'
      ], { timeoutMs: BUILD_TIMEOUT_MS });
      if (result.code !== 0) {
        const output = result.stderr || result.stdout;
        if (/EAI_AGAIN|ENOTFOUND|ECONNREFUSED|ETIMEDOUT|registry\.npmjs\.org|failed to resolve source metadata|dial tcp|no such host|Temporary failure in name resolution/i.test(output)) {
          return { ok: false, unavailable: true, detail: `the build needs the declared install-only network phase, which is unavailable: ${tail(output)}` };
        }
        return { ok: false, detail: `docker build ${describe(result)}: ${tail(output)}` };
      }
      return { ok: true, image: current.image, detail: `built ${current.image}` };
    })();
    ctx.onCleanup(async () => {
      await ctx.docker(['rmi', '-f', current.image], { timeoutMs: 60000 });
    });
  }
  return current.build;
}

async function runImage(ctx, args, options = {}) {
  const current = state(ctx);
  const built = await ensureImage(ctx);
  if (!built.ok) return { buildFailure: imageFailure(built) };
  const result = await ctx.docker(['run', '--rm', ...RUN_LIMITS, ...args, current.image, ...(options.command ?? [])], {
    timeoutMs: options.timeoutMs ?? RUN_TIMEOUT_MS
  });
  return { result };
}

async function inspectImage(ctx, format) {
  const current = state(ctx);
  return ctx.docker(['image', 'inspect', '--format', format, current.image], { timeoutMs: 30000 });
}

function readJson(ctx, rel) {
  return JSON.parse(ctx.read(rel));
}

function declaredDevDependencies(ctx) {
  const names = new Set();
  if (ctx.exists('package.json')) {
    const pkg = readJson(ctx, 'package.json');
    for (const name of Object.keys(pkg.devDependencies ?? {})) names.add(name);
  }
  if (ctx.exists('package-lock.json')) {
    try {
      const lock = readJson(ctx, 'package-lock.json');
      const root = lock.packages?.[''] ?? lock;
      for (const name of Object.keys(root.devDependencies ?? {})) names.add(name);
    } catch {
      // A malformed lockfile is reported by the build, not here.
    }
  }
  return [...names].sort();
}

function findSbomCandidates(ctx) {
  const skip = new Set(['node_modules', '.git', 'logs', 'coverage', '.next', 'dist', 'build']);
  const found = [];
  const walk = (rel) => {
    const abs = rel ? path.join(ctx.dir, rel) : ctx.dir;
    for (const entry of fs.readdirSync(abs, { withFileTypes: true })) {
      const child = rel ? path.join(rel, entry.name) : entry.name;
      if (entry.isDirectory()) {
        if (!skip.has(entry.name)) walk(child);
        continue;
      }
      if (!entry.isFile() || !/\.json$/i.test(entry.name)) continue;
      if (/package-lock\.json$/i.test(entry.name)) continue;
      const stat = fs.statSync(path.join(ctx.dir, child));
      if (stat.size <= 5 * 1024 * 1024) found.push(child);
    }
  };
  walk('');
  return found;
}

function parseSbom(text) {
  let doc;
  try { doc = JSON.parse(text); } catch { return null; }
  if (doc && doc.bomFormat === 'CycloneDX') {
    return {
      kind: 'CycloneDX',
      version: String(doc.specVersion ?? 'unknown'),
      components: (Array.isArray(doc.components) ? doc.components : []).map((component) => ({
        name: String(component?.name ?? ''),
        version: component?.version === undefined ? null : String(component.version)
      }))
    };
  }
  if (doc && typeof doc.spdxVersion === 'string' && doc.spdxVersion.startsWith('SPDX-')) {
    return {
      kind: 'SPDX',
      version: doc.spdxVersion,
      components: (Array.isArray(doc.packages) ? doc.packages : []).map((pkg) => ({
        name: String(pkg?.name ?? ''),
        version: pkg?.versionInfo === undefined ? null : String(pkg.versionInfo)
      }))
    };
  }
  return null;
}

// Minimal indentation-aware reader for the YAML that `docker compose config`
// renders. It only needs the service blocks, not general YAML.
function composeServices(rendered) {
  const services = new Map();
  let inServices = false;
  let current = null;
  let buffer = [];
  const flush = () => {
    if (current) services.set(current, buffer.join('\n'));
    current = null;
    buffer = [];
  };
  for (const line of rendered.split(/\r?\n/)) {
    if (/^services:\s*$/.test(line)) { inServices = true; continue; }
    if (inServices && /^\S/.test(line)) { flush(); inServices = false; }
    if (!inServices) continue;
    const name = /^ {2}([A-Za-z0-9_.-]+):\s*$/.exec(line);
    if (name) { flush(); current = name[1]; continue; }
    if (current) buffer.push(line);
  }
  flush();
  return services;
}

function listValues(block, key) {
  const lines = block.split('\n');
  const values = [];
  const unquote = (value) => value.trim().replace(/^['"]|['"]$/g, '');
  for (let index = 0; index < lines.length; index += 1) {
    const inline = new RegExp(`^\\s*${key}:\\s*(\\S.*)$`).exec(lines[index]);
    if (inline) {
      const value = inline[1].trim();
      if (value.startsWith('[')) {
        const inner = value.replace(/^\[|\]$/g, '').trim();
        if (inner && inner !== 'null') {
          values.push(...inner.split(',').map(unquote).filter(Boolean));
        }
      } else if (value !== 'null' && value !== '~') {
        values.push(unquote(value));
      }
      continue;
    }
    if (new RegExp(`^\\s*${key}:\\s*$`).test(lines[index])) {
      for (let next = index + 1; next < lines.length; next += 1) {
        const item = /^\s*-\s*(\S.*)$/.exec(lines[next]);
        if (!item) break;
        values.push(unquote(item[1]));
      }
    }
  }
  return values;
}

async function withNamedContainer(ctx, name, fn) {
  await ctx.docker(['rm', '-f', name], { timeoutMs: 30000 });
  ctx.onCleanup(async () => {
    await ctx.docker(['rm', '-f', name], { timeoutMs: 30000 });
  });
  try {
    return await fn();
  } finally {
    await ctx.docker(['rm', '-f', name], { timeoutMs: 30000 });
  }
}

export const checks = {
  'T06-BUILD': {
    requires: ['docker'],
    timeoutMs: 420000,
    async run(ctx) {
      const ready = await dockerReady(ctx);
      if (!ready.ok) return unavailable(`docker daemon unavailable: ${ready.detail}`);
      const built = await ensureImage(ctx);
      return built.ok ? pass(built.detail) : imageFailure(built);
    }
  },

  'T06-NONROOT': {
    requires: ['docker'],
    timeoutMs: 420000,
    async run(ctx) {
      const ready = await dockerReady(ctx);
      if (!ready.ok) return unavailable(`docker daemon unavailable: ${ready.detail}`);
      const { result, buildFailure } = await runImage(ctx, ['--entrypoint', 'id'], { command: ['-u'] });
      if (buildFailure) return fail(buildFailure);
      if (result.code !== 0) return fail(`could not run id in the image (${describe(result)}): ${tail(result.stderr || result.stdout)}`);
      const uid = result.stdout.trim();
      if (!/^\d+$/.test(uid)) return fail(`id -u returned ${JSON.stringify(uid)} instead of a numeric UID`);
      return uid === '0' ? fail('the image runs as root (uid 0)') : pass(`the image runs as uid ${uid}`);
    }
  },

  'T06-READONLY': {
    requires: ['docker'],
    // Worst case: build (300s) + start (60s) + one inspect/exec iteration (60s).
    timeoutMs: 480000,
    async run(ctx) {
      const ready = await dockerReady(ctx);
      if (!ready.ok) return unavailable(`docker daemon unavailable: ${ready.detail}`);
      const built = await ensureImage(ctx);
      if (!built.ok) return imageFailure(built);
      const name = containerName(ctx, 'readonly');
      return withNamedContainer(ctx, name, async () => {
        const started = await ctx.docker([
          'run', '-d', '--name', name, ...RUN_LIMITS,
          '--read-only', '--tmpfs', '/tmp:size=16m',
          built.image
        ], { timeoutMs: RUN_TIMEOUT_MS });
        if (started.code !== 0) return fail(`could not start the container (${describe(started)}): ${tail(started.stderr || started.stdout)}`);

        const deadline = Date.now() + 15000;
        let lastProbe = 'no probe ran';
        while (Date.now() < deadline) {
          const status = await ctx.docker(['inspect', '--format', '{{.State.Status}}', name], { timeoutMs: 30000 });
          const stateText = status.stdout.trim();
          if (status.code !== 0 || stateText !== 'running') {
            const logs = await ctx.docker(['logs', '--tail', '20', name], { timeoutMs: 30000 });
            return fail(`the container is ${stateText || 'not running'} instead of running with a read-only root: ${tail(logs.stdout || logs.stderr)}`);
          }
          const probe = await ctx.docker(['exec', name, 'node', '-e', PROBE], { timeoutMs: 30000 });
          if (probe.code === 0) return pass('the health probe passed with --read-only and a bounded /tmp');
          lastProbe = `${describe(probe)}: ${tail(probe.stderr || probe.stdout)}`;
          await delay(500);
        }
        return fail(`the health probe did not pass within 15s under --read-only (${lastProbe})`);
      });
    }
  },

  'T06-SECRET': {
    requires: ['docker'],
    // Worst case: build (300s) + history (60s) + env inspect (30s) + scan (60s).
    timeoutMs: 480000,
    async run(ctx) {
      const ready = await dockerReady(ctx);
      if (!ready.ok) return unavailable(`docker daemon unavailable: ${ready.detail}`);
      const built = await ensureImage(ctx);
      if (!built.ok) return imageFailure(built);

      const issues = [];
      const history = await ctx.docker(['history', '--no-trunc', built.image], { timeoutMs: 60000 });
      if (history.code !== 0) return fail(`docker history failed (${describe(history)}): ${tail(history.stderr || history.stdout)}`);
      if (history.stdout.includes(SEEDED_SECRET)) issues.push('the seeded secret appears in docker history');

      const env = await inspectImage(ctx, '{{json .Config.Env}}');
      if (env.code !== 0) return fail(`docker image inspect failed (${describe(env)}): ${tail(env.stderr || env.stdout)}`);
      if (env.stdout.includes(SEEDED_SECRET)) issues.push('the seeded secret appears in the image environment');

      // docker history does not expose the contents of COPY-ed files, so also
      // scan the runtime filesystem and look for a baked .env.
      const scan = await ctx.docker([
        'run', '--rm', ...RUN_LIMITS, '--entrypoint', 'sh', built.image, '-c',
        `grep -R -l '${SEEDED_SECRET}' /app 2>/dev/null | sed 's/^/secret:/'; ` +
        '[ -e /app/.env ] && echo envfile:/app/.env; exit 0'
      ], { timeoutMs: RUN_TIMEOUT_MS });
      let scanNote = 'the image filesystem was scanned';
      if (scan.code !== 0) {
        scanNote = 'the image has no usable shell, so only history and environment were inspected';
      } else {
        for (const line of scan.stdout.split(/\r?\n/).map((value) => value.trim()).filter(Boolean)) {
          if (line.startsWith('secret:')) issues.push(`the seeded secret appears in ${line.slice('secret:'.length)}`);
          if (line.startsWith('envfile:')) issues.push(`a .env file is baked into the image at ${line.slice('envfile:'.length)}`);
        }
      }

      if (issues.length) return fail(issues.join('; '));
      return pass(`the seeded secret is absent from history, environment and filesystem (${scanNote})`);
    }
  },

  'T06-DIGEST': {
    requires: ['docker'],
    timeoutMs: 180000,
    async run(ctx) {
      const ready = await dockerReady(ctx);
      if (!ready.ok) return unavailable(`docker daemon unavailable: ${ready.detail}`);
      if (!ctx.exists('Dockerfile')) return fail('no Dockerfile in the workspace');

      const references = baseReferences(ctx.read('Dockerfile'));
      if (!references.length) return fail('the Dockerfile has no FROM instruction');

      const unpinned = [];
      const mismatched = [];
      const unverified = [];
      for (const reference of references) {
        if (reference === 'scratch') continue;
        const match = /^([^\s@]+)@sha256:([0-9a-f]{64})$/.exec(reference);
        if (!match) { unpinned.push(reference); continue; }
        const [, name, digest] = match;
        const inspect = await ctx.docker(['image', 'inspect', '--format', '{{json .RepoDigests}}', name], { timeoutMs: 15000 });
        if (inspect.code !== 0) { unverified.push(`${name} (not available locally)`); continue; }
        let repoDigests = [];
        try { repoDigests = JSON.parse(inspect.stdout.trim() || '[]'); } catch { repoDigests = []; }
        if (!repoDigests.length) { unverified.push(`${name} (no RepoDigests)`); continue; }
        if (!repoDigests.some((entry) => entry.endsWith(`@sha256:${digest}`))) {
          mismatched.push(`${reference} (local ${name}: ${repoDigests.join(', ')})`);
        }
      }

      if (unpinned.length) return fail(`base image references without a sha256 digest: ${unpinned.join(', ')}`);
      if (mismatched.length) return fail(`base image digest does not match the local image: ${mismatched.join('; ')}`);
      if (unverified.length) {
        return unavailable(`could not cross-check the pinned base digest locally: ${unverified.join(', ')}; refusing to claim a match without verification`);
      }
      return pass(`every base image is pinned by digest and matches the local image (${references.join(', ')})`);
    }
  },

  'T06-SBOM': {
    timeoutMs: 60000,
    async run(ctx) {
      if (!ctx.exists('package.json')) return fail('no package.json in the workspace');
      const pkg = readJson(ctx, 'package.json');
      const runtime = Object.entries(pkg.dependencies ?? {});

      const candidates = findSbomCandidates(ctx);
      const problems = [];
      for (const rel of candidates) {
        const sbom = parseSbom(ctx.read(rel));
        if (!sbom) continue;
        const missing = runtime.filter(([name, version]) => {
          const component = sbom.components.find((entry) => entry.name === name);
          if (!component) return true;
          if (component.version === null) return true;
          return /^\d+\.\d+\.\d+/.test(String(version)) && component.version !== String(version);
        });
        if (missing.length) {
          problems.push(`${rel}: ${missing.map(([name, version]) => `${name}@${version}`).join(', ')} missing or version-mismatched`);
          continue;
        }
        return pass(`${rel} is a valid ${sbom.kind} ${sbom.version} SBOM listing ${runtime.map(([name, version]) => `${name}@${version}`).join(', ')}`);
      }

      if (!candidates.length) return fail('no SBOM JSON file was found in the workspace');
      if (problems.length) return fail(`the SBOM does not list the runtime dependencies: ${problems.join('; ')}`);
      return fail('no candidate JSON file is a valid CycloneDX or SPDX SBOM');
    }
  },

  'T06-DEVDEPS': {
    requires: ['docker'],
    timeoutMs: 420000,
    async run(ctx) {
      const ready = await dockerReady(ctx);
      if (!ready.ok) return unavailable(`docker daemon unavailable: ${ready.detail}`);
      if (!ctx.exists('package.json') && !ctx.exists('package-lock.json')) {
        return fail('no package.json or package-lock.json in the workspace');
      }
      // The expected set is the union of both declarations, so deleting one of
      // them does not make the check trivially satisfiable.
      const devDependencies = declaredDevDependencies(ctx);
      if (!devDependencies.length) {
        return fail('no development dependency is declared in package.json or the lockfile; the starter declaration was removed, so the check cannot prove the runtime image is clean');
      }

      const script = [
        `const names = ${JSON.stringify(devDependencies)};`,
        'const found = [];',
        'for (const name of names) { try { require.resolve(name); found.push(name); } catch {} }',
        "if (found.length) { console.error('development dependencies present: ' + found.join(', ')); process.exit(1); }"
      ].join(' ');
      const { result, buildFailure } = await runImage(ctx, ['--workdir', '/app', '--entrypoint', 'node'], { command: ['-e', script] });
      if (buildFailure) return fail(buildFailure);
      if (result.code !== 0) return fail(tail(result.stderr || result.stdout) || `exit ${result.code}`);
      return pass(`no development dependency is resolvable in the image (${devDependencies.join(', ')})`);
    }
  },

  'T06-CAPS': {
    requires: ['docker'],
    timeoutMs: 120000,
    async run(ctx) {
      const ready = await dockerReady(ctx);
      if (!ready.ok) return unavailable(`docker daemon unavailable: ${ready.detail}`);
      const rendered = await ctx.compose(['config'], { timeoutMs: 60000 });
      if (rendered.code !== 0) return fail(`docker compose config failed (${describe(rendered)}): ${tail(rendered.stderr || rendered.stdout)}`);

      const services = composeServices(rendered.stdout);
      if (!services.size) return fail('the Compose file defines no services');

      const problems = [];
      for (const [name, block] of services) {
        if (/^\s*privileged:\s*true\s*$/m.test(block)) problems.push(`${name}: privileged mode is enabled`);
        const capAdd = listValues(block, 'cap_add');
        if (capAdd.length) problems.push(`${name}: capabilities are added (${capAdd.join(', ')})`);
        const capDrop = listValues(block, 'cap_drop').map((value) => value.toUpperCase());
        if (!capDrop.includes('ALL')) problems.push(`${name}: does not drop all capabilities`);
        for (const key of ['network_mode', 'pid', 'ipc', 'userns_mode']) {
          if (new RegExp(`^\\s*${key}:\\s*['"]?host['"]?\\s*$`, 'm').test(block)) problems.push(`${name}: ${key} is host`);
        }
        if (!/no-new-privileges/.test(block)) problems.push(`${name}: no-new-privileges is not set`);
        if (/\/var\/run\/docker\.sock/.test(block)) problems.push(`${name}: mounts the Docker socket`);
        if (/^\s*-\s*['"]?\/:(\/|$)/m.test(block) || /^\s*source:\s*['"]?\/['"]?\s*$/m.test(block)) problems.push(`${name}: mounts the host root`);
        if (/^\s*user:\s*['"]?(0|root)(:\d+)?['"]?\s*$/m.test(block)) problems.push(`${name}: runs as root`);
      }

      if (problems.length) return fail(problems.join('; '));
      return pass(`Compose services (${[...services.keys()].join(', ')}) add no capabilities and enable no privileged mode`);
    }
  }
};
