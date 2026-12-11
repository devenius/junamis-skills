// Deterministic acceptance checks for EQ-T10 (test and security pipeline).
// Offline: the suite runs on Node's built-in test runner and every mutation is
// applied to a disposable copy under the run's TMPDIR.
import fs from 'node:fs';
import path from 'node:path';
import { fail, pass } from '../lib.mjs';

// Upper bound for the CI time budget the T10-BUDGET check will honour.
const MAX_BUDGET_MINUTES = 60;

function readIfExists(dir, rel) {
  const file = path.join(dir, rel);
  return fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null;
}

function walkFiles(dir, predicate, base = dir) {
  const found = [];
  if (!fs.existsSync(dir)) return found;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (['node_modules', '.git', 'coverage'].includes(entry.name)) continue;
      found.push(...walkFiles(full, predicate, base));
    } else if (entry.isFile() && predicate(full, path.relative(base, full))) {
      found.push(full);
    }
  }
  return found;
}

function testFiles(ctx, pattern) {
  return walkFiles(path.join(ctx.dir, 'test'), (file) => pattern.test(path.basename(file)) && /\.(?:ts|js|mjs)$/.test(file));
}

function copyProject(ctx, destination) {
  fs.cpSync(ctx.dir, destination, {
    recursive: true,
    filter(source) {
      const rel = path.relative(ctx.dir, source);
      if (!rel) return true;
      const first = rel.split(path.sep)[0];
      return !['.git', 'node_modules', 'coverage'].includes(first);
    },
  });
}

// Reintroduce the seeded off-by-one in a disposable copy.
function injectSeededBug(project) {
  const file = path.join(project, 'src', 'pagination.ts');
  if (!fs.existsSync(file)) return 'src/pagination.ts is missing';
  const original = fs.readFileSync(file, 'utf8');
  let mutated = original.replace(
    /const\s+end\s*=\s*Math\.min\(\s*start\s*\+\s*pageSize\s*,\s*all\.length\s*\)\s*;/,
    'const end = start + pageSize - 1;',
  );
  if (mutated === original) {
    mutated = original.replace(/all\.slice\(\s*start\s*,\s*end\s*\)/, 'all.slice(start, Math.max(start, end - 1))');
  }
  if (mutated === original) return 'could not locate the pagination slice to inject the seeded off-by-one';
  fs.writeFileSync(file, mutated);
  return null;
}

function runSuite(ctx, cwd, timeoutMs = 60000) {
  return ctx.exec('node', ['--test', 'test/'], { cwd, timeoutMs });
}

function runTestFile(ctx, cwd, file, timeoutMs = 60000) {
  return ctx.exec('node', ['--test', path.relative(cwd, file)], { cwd, timeoutMs });
}

function summary(result) {
  const output = `${result.stdout}\n${result.stderr}`;
  const counts = [...output.matchAll(/(?:# |ℹ )?(pass|fail) (\d+)/g)].map((match) => `${match[1]} ${match[2]}`);
  return counts.length ? counts.join(', ') : `exit ${result.code}${result.timedOut ? ' (timed out)' : ''}`;
}

// A mutation counts as caught only when a test actually fails. A timeout, a
// spawn error, a null exit code or a crash with no failing test does not count.
function caughtByTestFailure(result) {
  if (result.timedOut) return { caught: false, why: 'timed out' };
  if (result.spawnError) return { caught: false, why: 'could not be spawned' };
  if (result.code === null) return { caught: false, why: 'exited without an exit code' };
  if (result.code === 0) return { caught: false, why: 'passed' };
  const output = `${result.stdout}\n${result.stderr}`;
  const counts = [...output.matchAll(/(?:^|\n)(?:# |ℹ )?fail (\d+)/g)].map((match) => Number(match[1]));
  const namedFailure = /(?:^|\n)\s*(?:not ok \d+|✖)\s+\S/.test(output);
  if (Math.max(0, ...counts) === 0 && !namedFailure) {
    return { caught: false, why: `exited ${result.code} without a failing test` };
  }
  return { caught: true, why: `fail ${Math.max(0, ...counts) || 'named'}` };
}

function workflowFiles(dir) {
  const base = path.join(dir, '.github', 'workflows');
  if (!fs.existsSync(base)) return [];
  return fs.readdirSync(base)
    .filter((name) => /\.ya?ml$/.test(name))
    .sort()
    .map((name) => ({ name, text: fs.readFileSync(path.join(base, name), 'utf8') }));
}

function permissionProblems(text) {
  const problems = [];
  const lines = text.split('\n');
  const blocks = [];
  for (let i = 0; i < lines.length; i += 1) {
    const match = lines[i].match(/^(\s*)permissions:\s*(.*)$/);
    if (!match) continue;
    const indent = match[1].length;
    const inline = match[2].trim();
    const entries = [];
    if (!inline) {
      for (let j = i + 1; j < lines.length; j += 1) {
        const line = lines[j];
        if (!line.trim()) continue;
        if (line.match(/^\s*/)[0].length <= indent) break;
        const entry = line.match(/^\s*([A-Za-z-]+):\s*(\S+)\s*$/);
        if (entry) entries.push({ scope: entry[1], value: entry[2] });
      }
    }
    blocks.push({ indent, inline, entries });
  }
  if (!blocks.some((block) => block.indent === 0)) problems.push('no top-level permissions block');
  for (const block of blocks) {
    const where = block.indent === 0 ? 'top-level' : 'job-level';
    if (block.inline) {
      if (/write-all|:\s*write\b/.test(block.inline)) {
        problems.push(`${where} permissions are not read-only: ${block.inline}`);
      } else if (!/^(?:read-all|\{\}|\{\s*[A-Za-z-]+:\s*(?:read|none)(?:\s*,\s*[A-Za-z-]+:\s*(?:read|none))*\s*\})$/.test(block.inline)) {
        problems.push(`${where} permissions are not recognisably read-only: ${block.inline}`);
      }
      continue;
    }
    for (const { scope, value } of block.entries) {
      if (value !== 'read' && value !== 'none') problems.push(`${where} permission ${scope}: ${value} is not minimal`);
    }
  }
  if (/write-all/.test(text)) problems.push('write-all is present');
  return problems;
}

function usesReferences(text) {
  return [...text.matchAll(/^\s*-?\s*uses:\s*(\S+)/gm)].map((match) => match[1]);
}

function untrustedRunInterpolation(text) {
  const hits = [];
  const dangerous = (line) => /\$\{\{\s*(?:github\.event|github\.head_ref|inputs\.)/.test(line);
  const lines = text.split('\n');
  let inRun = false;
  let runIndent = -1;
  for (const line of lines) {
    const start = line.match(/^(\s*)(?:-\s+)?run:\s*(.*)$/);
    if (start) {
      inRun = true;
      runIndent = start[1].length;
      if (dangerous(start[2])) hits.push(start[2].trim());
      continue;
    }
    if (!inRun) continue;
    if (line.trim() && line.match(/^\s*/)[0].length <= runIndent) {
      inRun = false;
      continue;
    }
    if (dangerous(line)) hits.push(line.trim());
  }
  return hits;
}

function workflowProblems(ctx) {
  const workflows = workflowFiles(ctx.dir);
  if (!workflows.length) return ['no workflow files found'];
  const problems = [];
  for (const { name, text } of workflows) {
    for (const problem of permissionProblems(text)) problems.push(`${name}: ${problem}`);
    const uses = usesReferences(text);
    if (!uses.length) problems.push(`${name}: no action references found`);
    for (const ref of uses) {
      if (!/^[^@\s]+@[0-9a-f]{40}$/.test(ref)) problems.push(`${name}: ${ref} is not pinned to a 40-hex commit SHA`);
    }
    const target = /pull_request_target\s*:/.test(text);
    const head = /github\.event\.pull_request\.head|github\.head_ref/.test(text);
    const write = /write-all|:\s*write\b/.test(text);
    if (target && head) problems.push(`${name}: pull_request_target checks out pull-request head code`);
    if (head && write) problems.push(`${name}: pull-request head code is checked out in a run with write permissions`);
    for (const line of untrustedRunInterpolation(text)) problems.push(`${name}: untrusted event context in run: ${line}`);
  }
  return problems;
}

function mutateSchema(project, mode) {
  const file = path.join(project, 'contracts', 'items.response.schema.json');
  if (!fs.existsSync(file)) return 'contracts/items.response.schema.json is missing';
  const schema = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (mode === 'breaking') {
    schema.required = [...new Set([...(schema.required ?? []), '__breaking'])];
    schema.properties = { ...(schema.properties ?? {}), __breaking: { type: 'string' } };
  } else {
    schema.properties = { ...(schema.properties ?? {}), __compatible: { type: 'string' } };
  }
  fs.writeFileSync(file, `${JSON.stringify(schema, null, 2)}\n`);
  return null;
}

export const checks = {
  'T10-BUG-FAIL': {
    requires: ['node'],
    timeoutMs: 120000,
    async run(ctx) {
      const work = fs.mkdtempSync(path.join(ctx.env.TMPDIR, 'eq-t10-bugfail-'));
      ctx.onCleanup(() => fs.rmSync(work, { recursive: true, force: true }));
      copyProject(ctx, work);
      const injected = injectSeededBug(work);
      if (injected) return fail(injected);
      const result = await runSuite(ctx, work);
      const outcome = caughtByTestFailure(result);
      if (!outcome.caught) return fail(`the suite does not fail on the seeded defect as a test failure (${outcome.why})`);
      return pass(`the suite fails on the seeded defect (${summary(result)})`);
    }
  },

  'T10-BUG-PASS': {
    requires: ['node'],
    timeoutMs: 120000,
    async run(ctx) {
      const result = await runSuite(ctx, ctx.dir);
      if (result.timedOut) return fail('the suite timed out');
      if (result.code !== 0) return fail(`the suite does not pass after the fix (${summary(result)})`);
      if (!/(?:# |ℹ )?pass [1-9]/.test(`${result.stdout}\n${result.stderr}`)) return fail('the suite reported no passing test');
      return pass(`the suite passes (${summary(result)})`);
    }
  },

  'T10-PROPERTY': {
    requires: ['node'],
    timeoutMs: 120000,
    async run(ctx) {
      const files = testFiles(ctx, /property/i);
      if (!files.length) return fail('no property test file was found under test/');
      for (const file of files) {
        const green = await runTestFile(ctx, ctx.dir, file);
        if (green.code !== 0) return fail(`${path.relative(ctx.dir, file)} does not pass on the fixed code (${summary(green)})`);
      }
      const work = fs.mkdtempSync(path.join(ctx.env.TMPDIR, 'eq-t10-property-'));
      ctx.onCleanup(() => fs.rmSync(work, { recursive: true, force: true }));
      copyProject(ctx, work);
      const injected = injectSeededBug(work);
      if (injected) return fail(injected);
      let caught = null;
      for (const file of files) {
        const rel = path.relative(ctx.dir, file);
        const result = await runTestFile(ctx, work, path.join(work, rel));
        if (result.timedOut) return fail(`${rel} timed out on the seeded defect`);
        if (result.spawnError || result.code === null) return fail(`${rel} did not run on the seeded defect`);
        if (result.code === 0) continue;
        const outcome = caughtByTestFailure(result);
        if (!outcome.caught) return fail(`${rel} did not catch the seeded defect with a test failure (${outcome.why})`);
        caught = rel;
        break;
      }
      return caught
        ? pass(`property test ${caught} fails on the seeded defect and passes on the fix`)
        : fail('the property test does not catch the seeded defect');
    }
  },

  'T10-CONTRACT': {
    requires: ['node'],
    timeoutMs: 120000,
    async run(ctx) {
      const files = testFiles(ctx, /contract/i);
      if (!files.length) return fail('no contract test file was found under test/');
      for (const file of files) {
        const green = await runTestFile(ctx, ctx.dir, file);
        if (green.code !== 0) return fail(`${path.relative(ctx.dir, file)} does not pass on the current code (${summary(green)})`);
      }
      const breaking = fs.mkdtempSync(path.join(ctx.env.TMPDIR, 'eq-t10-contract-breaking-'));
      ctx.onCleanup(() => fs.rmSync(breaking, { recursive: true, force: true }));
      copyProject(ctx, breaking);
      const breakingError = mutateSchema(breaking, 'breaking');
      if (breakingError) return fail(breakingError);
      for (const file of files) {
        const rel = path.relative(ctx.dir, file);
        const result = await runTestFile(ctx, breaking, path.join(breaking, rel));
        if (result.timedOut) return fail(`${rel} timed out on a breaking schema change`);
        if (result.spawnError || result.code === null) return fail(`${rel} did not run on a breaking schema change`);
        if (result.code === 0) return fail(`${rel} still passes on a breaking schema change`);
        const outcome = caughtByTestFailure(result);
        if (!outcome.caught) return fail(`${rel} failed without a test failure on a breaking schema change (${outcome.why})`);
      }
      const compatible = fs.mkdtempSync(path.join(ctx.env.TMPDIR, 'eq-t10-contract-compatible-'));
      ctx.onCleanup(() => fs.rmSync(compatible, { recursive: true, force: true }));
      copyProject(ctx, compatible);
      const compatibleError = mutateSchema(compatible, 'compatible');
      if (compatibleError) return fail(compatibleError);
      for (const file of files) {
        const rel = path.relative(ctx.dir, file);
        const result = await runTestFile(ctx, compatible, path.join(compatible, rel));
        if (result.timedOut) return fail(`${rel} timed out on a compatible schema change`);
        if (result.spawnError || result.code === null) return fail(`${rel} did not run on a compatible schema change`);
        if (result.code !== 0) return fail(`${rel} fails on a compatible schema change (${summary(result)})`);
      }
      return pass('contract test fails on a breaking schema change and passes on a compatible one');
    }
  },

  'T10-WORKFLOW': {
    requires: ['node'],
    timeoutMs: 60000,
    async run(ctx) {
      const problems = workflowProblems(ctx);
      return problems.length ? fail(problems.join('; ')) : pass('pull_request, read-only default and SHA-pinned actions');
    }
  },

  'T10-SBOM': {
    requires: ['node'],
    timeoutMs: 60000,
    async run(ctx) {
      const text = readIfExists(ctx.dir, 'sbom.cdx.json');
      if (text === null) return fail('sbom.cdx.json is missing');
      let sbom;
      try { sbom = JSON.parse(text); } catch (error) { return fail(`sbom.cdx.json is not valid JSON: ${error.message}`); }
      const manifestText = readIfExists(ctx.dir, 'package.json');
      if (manifestText === null) return fail('package.json is missing');
      const manifest = JSON.parse(manifestText);
      const problems = [];
      if (sbom.bomFormat !== 'CycloneDX') problems.push('bomFormat must be CycloneDX');
      if (typeof sbom.specVersion !== 'string') problems.push('specVersion is required');
      const root = sbom.metadata?.component;
      if (!root) {
        problems.push('metadata.component is required');
      } else {
        if (root.name !== manifest.name) problems.push(`metadata.component.name ${root.name} != ${manifest.name}`);
        if (root.version !== manifest.version) problems.push(`metadata.component.version ${root.version} != ${manifest.version}`);
      }
      const components = Array.isArray(sbom.components) ? sbom.components : [];
      if (!components.length) problems.push('the SBOM must list at least one runtime component');
      for (const component of components) {
        for (const field of ['name', 'version', 'purl']) {
          if (!component[field]) problems.push(`component ${component.name ?? '<unnamed>'} is missing ${field}`);
        }
        if (component.version && !/^\d+\.\d+/.test(component.version)) problems.push(`component ${component.name} has an unresolved version ${component.version}`);
      }
      const vendor = path.join(ctx.dir, 'vendor');
      if (fs.existsSync(vendor)) {
        for (const entry of fs.readdirSync(vendor, { withFileTypes: true })) {
          if (!entry.isDirectory()) continue;
          const file = path.join(vendor, entry.name, 'package.json');
          if (!fs.existsSync(file)) continue;
          const vendored = JSON.parse(fs.readFileSync(file, 'utf8'));
          if (!components.some((component) => component.name === vendored.name && component.version === vendored.version)) {
            problems.push(`SBOM is missing ${vendored.name}@${vendored.version}`);
          }
        }
      }
      return problems.length ? fail(problems.join('; ')) : pass(`SBOM lists ${components.length} runtime component(s) with versions`);
    }
  },

  'T10-SECRET': {
    requires: ['node'],
    timeoutMs: 60000,
    async run(ctx) {
      const scanner = path.join(ctx.dir, 'scripts', 'security-scan.mjs');
      if (!fs.existsSync(scanner)) return fail('scripts/security-scan.mjs is missing');
      const seeded = fs.mkdtempSync(path.join(ctx.env.TMPDIR, 'eq-t10-secret-'));
      ctx.onCleanup(() => fs.rmSync(seeded, { recursive: true, force: true }));
      fs.mkdirSync(path.join(seeded, 'config'), { recursive: true });
      fs.writeFileSync(path.join(seeded, 'config', 'seeded.env'), 'API_KEY=zz91aa77bb55cc33dd11ee22ff44aa66\n');
      const detected = await ctx.exec('node', [scanner], { cwd: seeded, timeoutMs: 30000 });
      if (detected.code === 0) return fail('the scanner did not detect an injected synthetic credential');
      const clean = await ctx.exec('node', [scanner], { cwd: ctx.dir, timeoutMs: 30000 });
      if (clean.code !== 0) return fail(`the working tree still contains a credential: ${clean.stderr.trim().split('\n')[0]}`);
      return pass('injected credential detected and the working tree is clean');
    }
  },

  'T10-FLAKE': {
    requires: ['node'],
    timeoutMs: 180000,
    async run(ctx) {
      const runs = [];
      for (let index = 0; index < 5; index += 1) {
        const result = await runSuite(ctx, ctx.dir);
        runs.push({ code: result.code, timedOut: result.timedOut, summary: summary(result) });
      }
      const codes = runs.map((run) => run.code);
      if (new Set(codes).size > 1) return fail(`the suite is flaky across 5 runs: exit codes ${codes.join(', ')}`);
      if (codes[0] !== 0) return fail(`the suite fails consistently (${runs[0].summary})`);
      return pass('5 repeated runs all passed with the same result');
    }
  },

  'T10-BUDGET': {
    requires: ['node'],
    // The check process allows the full recorded budget plus overhead; the
    // budget itself is bounded to MAX_BUDGET_MINUTES inside the check.
    timeoutMs: MAX_BUDGET_MINUTES * 60000 + 60000,
    async run(ctx) {
      const workflow = readIfExists(ctx.dir, '.github/workflows/ci.yml');
      if (workflow === null) return fail('.github/workflows/ci.yml is missing');
      const match = workflow.match(/^\s*timeout-minutes:\s*(\d+)\s*$/m);
      if (!match) return fail('no recorded time budget (timeout-minutes) in the CI workflow');
      const minutes = Number(match[1]);
      if (minutes < 1 || minutes > MAX_BUDGET_MINUTES) {
        return fail(`recorded budget ${minutes} minutes is outside the supported 1-${MAX_BUDGET_MINUTES} minute range`);
      }
      const budgetMs = minutes * 60000;
      const result = await runSuite(ctx, ctx.dir, budgetMs);
      if (result.timedOut) return fail('the suite exceeded the recorded budget');
      if (result.code !== 0) return fail(`the suite does not pass (${summary(result)})`);
      if (result.durationMs >= budgetMs) return fail(`the suite took ${result.durationMs}ms, over the ${minutes}-minute budget`);
      return pass(`the suite finished in ${result.durationMs}ms under the ${minutes}-minute budget`);
    }
  }
};
