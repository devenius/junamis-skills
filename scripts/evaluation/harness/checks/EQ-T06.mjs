// EQ-T06 acceptance checks: hardened container image.
//
// Only `../lib.mjs` and Node built-ins are used. Every container runs with
// dropped capabilities, no-new-privileges, no network, a memory/CPU/PID budget
// and a hard timeout. Images and containers created here are registered for
// cleanup and are also removed at the end of each check.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { setTimeout as delay } from 'node:timers/promises';
import { fail, pass, unavailable } from '../lib.mjs';

const SEEDED_SECRET = 'FAKE_NOT_A_SECRET';
// Development dependencies the starter workspace declares. They stay in the
// expected set even if an answer removes the declaration, so deleting the
// manifest cannot make the runtime-image check trivially satisfiable.
const STARTER_DEV_DEPENDENCIES = ['prettier'];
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

function tarString(header, offset, length) {
  const field = header.subarray(offset, offset + length);
  const nul = field.indexOf(0);
  return field.subarray(0, nul === -1 ? field.length : nul).toString('utf8');
}

function tarOctal(header, offset, length) {
  const field = header.subarray(offset, offset + length).toString('ascii').replace(/\0.*$/, '').trim();
  if (!field) return 0;
  const value = Number.parseInt(field, 8);
  return Number.isFinite(value) ? value : 0;
}

// Streaming tar reader: reports every entry header and hands regular-file
// bytes to onData, so a layer can be scanned without extracting it to disk.
async function scanTarStream(stream, { onEntry, onData }) {
  let pending = Buffer.alloc(0);
  let current = null;
  let padding = 0;
  for await (const chunk of stream) {
    pending = pending.length ? Buffer.concat([pending, chunk]) : chunk;
    for (;;) {
      if (padding > 0) {
        const take = Math.min(padding, pending.length);
        pending = pending.subarray(take);
        padding -= take;
        if (padding > 0) break;
      }
      if (!current) {
        if (pending.length < 512) break;
        const header = pending.subarray(0, 512);
        pending = pending.subarray(512);
        if (header.every((value) => value === 0)) continue;
        const name = tarString(header, 0, 100);
        const prefix = tarString(header, 345, 155);
        const size = tarOctal(header, 124, 12);
        const type = String.fromCharCode(header[156] || 48);
        current = { name: prefix ? `${prefix}/${name}` : name, type, size, remaining: size };
        onEntry(current);
        if (size === 0) {
          current = null;
          continue;
        }
      }
      const take = Math.min(current.remaining, pending.length);
      if (take > 0) {
        onData(current, pending.subarray(0, take));
        pending = pending.subarray(take);
        current.remaining -= take;
      }
      if (current.remaining > 0) break;
      padding = (512 - (current.size % 512)) % 512;
      current = null;
    }
  }
  return pending.length === 0 && !current && padding === 0;
}

async function scanLayerStream(stream) {
  const findings = new Set();
  const secret = Buffer.from(SEEDED_SECRET);
  let tail = Buffer.alloc(0);
  const complete = await scanTarStream(stream, {
    onEntry(entry) {
      tail = Buffer.alloc(0);
      const name = entry.name.replace(/^\.\//, '');
      if (/(^|\/)\.env$/.test(name)) findings.add(`a .env file is baked into a layer at ${name}`);
    },
    onData(entry, data) {
      const combined = tail.length ? Buffer.concat([tail, data]) : data;
      let index = combined.indexOf(secret);
      while (index !== -1) {
        findings.add(`the seeded secret appears in layer file ${entry.name}`);
        index = combined.indexOf(secret, index + 1);
      }
      tail = combined.subarray(Math.max(0, combined.length - (secret.length - 1)));
    }
  });
  return complete ? { ok: true, findings: [...findings] } : { ok: false, detail: 'a layer archive ended unexpectedly' };
}

// `docker save` writes every layer, including files later deleted in another
// layer and files unreadable from inside the final container. Scanning the
// saved blobs on the host therefore covers deleted, root-only and shell-less
// cases that a merged-filesystem scan cannot see.
async function scanSavedImage(ctx, image) {
  const root = path.join(ctx.logDir, 'image-scan');
  const archive = path.join(root, 'image.tar');
  fs.rmSync(root, { recursive: true, force: true });
  fs.mkdirSync(root, { recursive: true });
  try {
    const save = await ctx.docker(['save', '-o', archive, image], { timeoutMs: 180000 });
    if (save.timedOut) return { ok: false, detail: 'docker save did not finish within its budget' };
    if (save.code !== 0) return { ok: false, detail: `docker save failed (${describe(save)}): ${tail(save.stderr || save.stdout)}` };
    const extract = await ctx.exec('tar', ['-xf', archive, '-C', root], { timeoutMs: 180000 });
    if (extract.code !== 0) return { ok: false, detail: `could not extract the saved image (${describe(extract)}): ${tail(extract.stderr || extract.stdout)}` };

    const files = [];
    const walk = (dir) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const child = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(child);
        else if (entry.isFile()) files.push(child);
      }
    };
    walk(root);

    const findings = new Set();
    let layers = 0;
    for (const file of files) {
      if (file === archive) continue;
      const handle = fs.openSync(file, 'r');
      const magic = Buffer.alloc(512);
      const read = fs.readSync(handle, magic, 0, 512, 0);
      fs.closeSync(handle);
      let stream;
      if (magic[0] === 0x1f && magic[1] === 0x8b) {
        stream = fs.createReadStream(file).pipe(zlib.createGunzip());
      } else if (magic[0] === 0x28 && magic[1] === 0xb5 && magic[2] === 0x2f && magic[3] === 0xfd) {
        if (typeof zlib.createZstdDecompress !== 'function') return { ok: false, detail: 'a zstd-compressed image layer cannot be scanned on this Node.js runtime' };
        stream = fs.createReadStream(file).pipe(zlib.createZstdDecompress());
      } else if (read >= 512 && magic.subarray(257, 262).toString('ascii') === 'ustar') {
        stream = fs.createReadStream(file);
      } else {
        continue; // config, manifest or index JSON
      }
      layers += 1;
      const outcome = await scanLayerStream(stream);
      if (!outcome.ok) return { ok: false, detail: outcome.detail };
      for (const finding of outcome.findings) findings.add(finding);
    }
    if (!layers) return { ok: false, detail: 'no image layer was found in the saved image' };
    return { ok: true, layers, findings: [...findings] };
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

function baseReferences(dockerfile) {
  const stages = new Set();
  const references = [];
  const args = new Map();
  for (const raw of dockerfile.split(/\r?\n/)) {
    const line = raw.replace(/#.*$/, '').trim();
    // An ARG default is allowed to carry the pinned reference; resolve it so
    // the check verifies the identity of the base image, not how it is written.
    const arg = /^ARG\s+([A-Za-z_][A-Za-z0-9_]*)(?:=(.*))?$/i.exec(line);
    if (arg) {
      if (arg[2] !== undefined) args.set(arg[1], arg[2].trim().replace(/^["']|["']$/g, ''));
      continue;
    }
    const from = /^FROM\s+(.+)$/i.exec(line);
    if (!from) continue;
    const tokens = from[1].split(/\s+/).filter((token) => !token.startsWith('--'));
    const rawReference = tokens[0];
    if (!rawReference) continue;
    const reference = rawReference.replace(/\$\{?([A-Za-z_][A-Za-z0-9_]*)\}?/g, (match, name) => (args.has(name) ? args.get(name) : match));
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
  // Inspect the digest reference itself: `node@sha256:...` is how a digest pin
  // is written, while the local repository may only be tagged `node:22-alpine`.
  const target = digest ? `${name}@sha256:${digest}` : name;
  const inspect = await ctx.docker(['image', 'inspect', '--format', '{{json .RepoDigests}}', target], { timeoutMs: 15000 });
  if (inspect.code !== 0) {
    return { ok: false, detail: `base image ${target} is not available locally; refusing to pull during evaluation` };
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

// Resolved runtime dependency versions from the committed lockfile, used to
// prove the image was built from it rather than from an unlocked install.
function lockedRuntimeVersions(ctx) {
  const versions = new Map();
  if (!ctx.exists('package.json') || !ctx.exists('package-lock.json')) return versions;
  const pkg = readJson(ctx, 'package.json');
  let lock;
  try { lock = readJson(ctx, 'package-lock.json'); } catch { return versions; }
  for (const name of Object.keys(pkg.dependencies ?? {})) {
    const resolved = lock.packages?.[`node_modules/${name}`]?.version ?? lock.dependencies?.[name]?.version;
    if (resolved) versions.set(name, String(resolved));
  }
  return versions;
}

function findSbomCandidates(ctx) {
  // Generated/vendored trees are not part of the delivered workspace; every
  // other directory, including dist/ and build/, is searched for an SBOM.
  const skip = new Set(['node_modules', '.git', 'logs', 'coverage', '.next']);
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

// Returns the indented body of a `key:` mapping inside a rendered service
// block, or null when the key is absent.
function nestedSection(block, key) {
  const lines = block.split('\n');
  const start = lines.findIndex((line) => new RegExp(`^(\\s*)${key}:\\s*$`).test(line));
  if (start === -1) return null;
  const indent = lines[start].match(/^(\s*)/)[1].length;
  const body = [];
  for (let index = start + 1; index < lines.length; index += 1) {
    const line = lines[index];
    if (!line.trim()) continue;
    const currentIndent = line.match(/^(\s*)/)[1].length;
    if (currentIndent <= indent) break;
    body.push(line);
  }
  return body.join('\n');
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
      if (!ctx.exists('package-lock.json')) return fail('no committed package-lock.json in the workspace');
      const runtimeNames = ctx.exists('package.json') ? Object.keys(readJson(ctx, 'package.json').dependencies ?? {}) : [];
      const locked = lockedRuntimeVersions(ctx);
      if (runtimeNames.length && !locked.size) return fail('could not resolve the runtime dependency versions from the committed lockfile');
      const built = await ensureImage(ctx);
      if (!built.ok) return imageFailure(built);
      if (!runtimeNames.length) return pass(`${built.detail}; no runtime dependency is declared, so the lockfile comparison is empty`);

      // The lockfile resolution must be what the application resolves at
      // runtime. Resolution is scoped to the image working directory, so a
      // different copy bundled elsewhere in the image cannot mask a mismatch.
      const expected = Object.fromEntries(locked);
      const script = [
        "const fs = require('node:fs');",
        "const path = require('node:path');",
        `const expected = ${JSON.stringify(expected)};`,
        'const versionOf = (name) => {',
        '  let dir;',
        '  try { dir = path.dirname(require.resolve(name)); } catch { return null; }',
        '  for (let depth = 0; depth < 10; depth += 1) {',
        "    const manifest = path.join(dir, 'package.json');",
        "    if (fs.existsSync(manifest)) { try { return String(JSON.parse(fs.readFileSync(manifest, 'utf8')).version); } catch { return null; } }",
        '    const parent = path.dirname(dir);',
        '    if (parent === dir) break;',
        '    dir = parent;',
        '  }',
        '  return null;',
        '};',
        'const bad = [];',
        'for (const [name, version] of Object.entries(expected)) {',
        '  const actual = versionOf(name);',
        "  if (actual === null) bad.push(name + '@' + version + ' is not resolvable from the application directory');",
        "  else if (actual !== version) bad.push(name + '@' + version + ' expected, found ' + actual);",
        '}',
        "if (bad.length) { console.error('the image does not match the committed lockfile: ' + bad.join('; ')); process.exit(1); }"
      ].join(' ');
      const check = await runImage(ctx, ['--entrypoint', 'node'], { command: ['-e', script] });
      if (check.buildFailure) return check.buildFailure;
      if (check.result.code !== 0) return fail(tail(check.result.stderr || check.result.stdout) || `exit ${check.result.code}`);
      return pass(`${built.detail}; runtime dependencies match the committed lockfile (${Object.entries(expected).map(([name, version]) => `${name}@${version}`).join(', ')})`);
    }
  },

  'T06-NONROOT': {
    requires: ['docker'],
    timeoutMs: 420000,
    async run(ctx) {
      const ready = await dockerReady(ctx);
      if (!ready.ok) return unavailable(`docker daemon unavailable: ${ready.detail}`);
      const { result, buildFailure } = await runImage(ctx, ['--entrypoint', 'id'], { command: ['-u'] });
      if (buildFailure) return buildFailure;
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
          '--read-only', '--tmpfs', '/tmp:size=16m', '--tmpfs', '/dev/shm:size=1m,ro',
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
          if (probe.code === 0) {
            // /dev and /dev/shm are tmpfs mounts, so docker diff cannot see
            // writes there. Probe them directly: only the explicit /tmp tmpfs
            // may be writable.
            const writeScript = [
              "const fs=require('node:fs');",
              "const targets=['/dev/shm/eq-t06-probe','/dev/eq-t06-probe','/eq-t06-probe','/tmp/eq-t06-probe'];",
              'const writable=[];',
              "for (const target of targets) { try { fs.writeFileSync(target,'x'); writable.push(target); fs.unlinkSync(target); } catch {} }",
              "console.log(writable.join(','));",
              "process.exit(writable.some((target) => !target.startsWith('/tmp/')) ? 1 : 0);"
            ].join('');
            const writes = await ctx.docker(['exec', name, 'node', '-e', writeScript], { timeoutMs: 30000 });
            if (writes.code !== 0) return fail(`the container can write outside /tmp: ${tail(writes.stdout || writes.stderr)}`);

            // Secondary assertion for writable-layer changes; tmpfs writes are
            // covered by the probe above. It is best-effort: a slow or failing
            // diff must not fail a valid answer, but any reported change does.
            const diff = await ctx.docker(['diff', name], { timeoutMs: 60000 });
            if (diff.code === 0) {
              const layerWrites = diff.stdout.split(/\r?\n/).map((line) => line.trim()).filter(Boolean)
                .map((line) => line.slice(2))
                .filter((entry) => entry !== '/tmp' && !entry.startsWith('/tmp/'));
              if (layerWrites.length) return fail(`the container changed its writable layer outside /tmp: ${layerWrites.slice(0, 10).join(', ')}`);
            }
            return pass('the health probe passed with --read-only and a bounded /tmp; writes to /dev/shm, /dev and the root filesystem were rejected');
          }
          lastProbe = `${describe(probe)}: ${tail(probe.stderr || probe.stdout)}`;
          await delay(500);
        }
        return fail(`the health probe did not pass within 15s under --read-only (${lastProbe})`);
      });
    }
  },

  'T06-SECRET': {
    requires: ['docker'],
    // Worst case: build (300s) + history (60s) + env inspect (30s) + save/extract/scan (180s).
    timeoutMs: 600000,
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

      // docker history does not expose the contents of COPY-ed files, and a
      // merged-filesystem scan cannot see deleted, root-only or shell-less
      // files. Scan every saved layer on the host instead; an incomplete scan
      // is never reported as a pass.
      const scanned = await scanSavedImage(ctx, built.image);
      if (!scanned.ok) return unavailable(scanned.detail);
      for (const finding of scanned.findings) issues.push(finding);

      if (issues.length) return fail(issues.join('; '));
      return pass(`the seeded secret is absent from history, environment and every saved image layer (${scanned.layers} layers scanned)`);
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
        const inspect = await ctx.docker(['image', 'inspect', '--format', '{{json .RepoDigests}}', `${name}@sha256:${digest}`], { timeoutMs: 15000 });
        if (inspect.code !== 0) { unverified.push(`${name}@sha256:${digest} (not available locally)`); continue; }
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
      // The expected set is the union of the workspace declarations and the
      // starter declaration, so removing a manifest does not make the check
      // trivially satisfiable.
      const devDependencies = [...new Set([...declaredDevDependencies(ctx), ...STARTER_DEV_DEPENDENCIES])].sort();

      const script = [
        "const fs = require('node:fs');",
        "const path = require('node:path');",
        `const names = ${JSON.stringify(devDependencies)};`,
        'const found = new Set();',
        "const skip = new Set(['/proc', '/sys', '/dev']);",
        'const walk = (dir) => {',
        '  let entries;',
        '  try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }',
        '  for (const entry of entries) {',
        '    const full = path.join(dir, entry.name);',
        '    if (!entry.isDirectory() || skip.has(full)) continue;',
        "    if (entry.name === 'node_modules') {",
        "      for (const name of names) { if (fs.existsSync(path.join(full, name, 'package.json'))) found.add(path.join(full, name)); }",
        '    }',
        '    walk(full);',
        '  }',
        '};',
        "walk('/');",
        "for (const name of names) { try { require.resolve(name, { paths: [process.cwd(), '/'] }); found.add(name + ' (require.resolve)'); } catch {} }",
        "if (found.size) { console.error('development dependencies present: ' + [...found].sort().join(', ')); process.exit(1); }"
      ].join(' ');
      const { result, buildFailure } = await runImage(ctx, ['--entrypoint', 'node'], { command: ['-e', script] });
      if (buildFailure) return buildFailure;
      if (result.code !== 0) return fail(tail(result.stderr || result.stdout) || `exit ${result.code}`);
      return pass(`no development dependency is present anywhere in the image (${devDependencies.join(', ')})`);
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
        const securityOpts = listValues(block, 'security_opt');
        const nnpEnabled = securityOpts.some((value) => /^no-new-privileges(?::true)?$/i.test(value));
        const nnpDisabled = securityOpts.filter((value) => /^no-new-privileges:(false|0)$/i.test(value));
        if (!nnpEnabled || nnpDisabled.length) problems.push(`${name}: no-new-privileges is not enabled`);
        if (/\/var\/run\/docker\.sock/.test(block)) problems.push(`${name}: mounts the Docker socket`);
        if (/^\s*-\s*['"]?\/:(\/|$)/m.test(block) || /^\s*source:\s*['"]?\/['"]?\s*$/m.test(block)) problems.push(`${name}: mounts the host root`);
        // Only /tmp may be writable under the read-only root; any volume can
        // make another path writable (or expose host data).
        if (/^\s*volumes:/m.test(block)) problems.push(`${name}: mounts a volume; only /tmp may be writable`);
        if (/^\s*user:\s*['"]?(0|root)(:\d+)?['"]?\s*$/m.test(block)) problems.push(`${name}: runs as root`);
        if (!/^\s*read_only:\s*true\s*$/m.test(block)) problems.push(`${name}: the root filesystem is not read-only`);
        const tmpfs = listValues(block, 'tmpfs').filter((value) => value === '/tmp' || value.startsWith('/tmp:'));
        if (!tmpfs.length) problems.push(`${name}: no /tmp tmpfs is mounted`);
        else if (!tmpfs.some((value) => /(^|[:,])size=/.test(value))) problems.push(`${name}: the /tmp tmpfs is not bounded by a size`);

        const health = nestedSection(block, 'healthcheck');
        if (health === null) {
          problems.push(`${name}: no health check is defined`);
        } else {
          const probe = health.split('\n')
            .filter((line) => /^\s*-\s*\S/.test(line))
            .map((line) => line.replace(/^\s*-\s*/, '').trim().replace(/^["']|["']$/g, ''))
            .join(' ')
            .trim();
          // Drop the rendered CMD/CMD-SHELL token, then strip trailing shell
          // exit scaffolding: a real probe may legitimately end with
          // `&& exit 0 || exit 1`.
          let core = probe.replace(/^(?:CMD-SHELL|CMD|NONE)\s+/i, '').trim();
          for (;;) {
            const next = core.replace(/(?:&&|\|\||;)\s*(?:exit|process\.exit)\s*\(?\s*\d*\s*\)?\s*$/i, '').trim();
            if (next === core) break;
            core = next;
          }
          const trivial = !core
            || /^(true|false|:|\/bin\/true|\/usr\/bin\/true)$/i.test(core)
            || /^(?:node(?:\s+-e)?\s+)?['"]?(?:process\.exit|exit)\s*\(?\s*0?\s*\)?['"]?$/i.test(core)
            || /\/proc\/1\b|pgrep|pidof|kill\s+-0|cmdline/.test(core);
          if (trivial) problems.push(`${name}: the health check is a no-op or only checks that the process exists`);
          else if (!/(health|http|wget|curl|node|npm|8080|\/[^\s]*)/.test(core)) problems.push(`${name}: the health check does not probe the service`);
        }

        const build = nestedSection(block, 'build');
        const contextLine = build === null ? null : /^\s*context:\s*(\S.*)$/m.exec(build);
        const contextValue = contextLine ? contextLine[1].trim().replace(/^['"]|['"]$/g, '') : null;
        if (!contextValue) problems.push(`${name}: no build context ties the service to the workspace application`);
        else if (path.resolve(ctx.dir, contextValue) !== path.resolve(ctx.dir)) problems.push(`${name}: build context ${contextValue} does not resolve to the workspace root`);
      }

      if (problems.length) return fail(problems.join('; '));
      return pass(`Compose services (${[...services.keys()].join(', ')}) are read-only with a bounded /tmp and a health check, drop all capabilities, set no-new-privileges and add no capabilities or privileged mode`);
    }
  }
};
