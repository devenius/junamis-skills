// Deterministic acceptance checks for EQ-T10 (test and security pipeline).
// Offline: the suite runs on Node's built-in test runner and every mutation is
// applied to a disposable copy under the run's TMPDIR.
import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';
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

function allTestFiles(ctx) {
  return walkFiles(path.join(ctx.dir, 'test'), (file) => /\.(?:ts|js|mjs)$/.test(file));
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

// How a module exposes pagination. Named and default exports are both valid,
// but an anonymous default export is only trusted in a pagination-named file.
function paginationExport(text, rel = '') {
  if (/export\s+(?:async\s+)?function\s+paginate\b/.test(text)) return 'named';
  if (/export\s+(?:const|let|var)\s+paginate\b/.test(text)) return 'named';
  if (/export\s*\{[^}]*\bpaginate\b[^}]*\}/.test(text)) return 'named';
  if (/export\s+default\s+function\s+paginate\b/.test(text)) return 'default';
  if (/export\s+default\s+paginate\b/.test(text) && /(?:function|const|let|var)\s+paginate\b/.test(text)) return 'default';
  if (/export\s+default\s+function\b/.test(text) && /pagination/i.test(rel)) return 'default';
  return null;
}

// Locate the module that owns pagination. The starter keeps it in
// src/pagination.ts, but the preferred path is only a candidate: an answer may
// leave a type re-export there and own paginate in another module. Files whose
// path names pagination are tried before unrelated modules.
function findPaginationTarget(project) {
  const preferred = path.join(project, 'src', 'pagination.ts');
  const files = walkFiles(project, (candidate) => /\.(?:ts|js|mjs)$/.test(candidate))
    .filter((file) => !path.relative(project, file).split(path.sep).join('/').startsWith('test/'));
  const rank = (file) => {
    if (file === preferred) return 0;
    return /pagination/i.test(path.relative(project, file)) ? 1 : 2;
  };
  const candidates = [...new Set([preferred, ...files])].filter((file) => fs.existsSync(file));
  candidates.sort((a, b) => rank(a) - rank(b));
  for (const file of candidates) {
    const rel = path.relative(project, file).split(path.sep).join('/');
    const mode = paginationExport(fs.readFileSync(file, 'utf8'), rel);
    if (mode) return { file, mode };
  }
  return null;
}

// Reintroduce the seeded off-by-one in a disposable copy without depending on
// how the answer implemented pagination.
function injectSeededBug(project) {
  const target = findPaginationTarget(project);
  if (!target) return 'could not find a module exporting paginate under src/';
  const { file, mode } = target;
  const original = fs.readFileSync(file, 'utf8');
  let mutated = original.replace(
    /const\s+end\s*=\s*Math\.min\(\s*start\s*\+\s*pageSize\s*,\s*all\.length\s*\)\s*;/,
    'const end = start + pageSize - 1;',
  );
  if (mutated === original) {
    mutated = original.replace(/all\.slice\(\s*start\s*,\s*end\s*\)/, 'all.slice(start, Math.max(start, end - 1))');
  }
  if (mutated !== original) {
    fs.writeFileSync(file, mutated);
    return null;
  }

  // Fallback: keep the real module as an implementation file and wrap the
  // paginate export with the starter's off-by-one behavior.
  const ext = path.extname(file);
  const implName = `${path.basename(file, ext)}.__impl${ext}`;
  fs.renameSync(file, path.join(path.dirname(file), implName));
  const wrapper = [`export * from './${implName}';`];
  if (mode === 'default') {
    wrapper.push(
      `import __paginate from './${implName}';`,
      '',
      '// Seeded off-by-one defect reintroduced for the acceptance mutation.',
      'export default function paginate(all, page, pageSize) {',
      '  const start = (page - 1) * pageSize;',
      '  const result = __paginate(all, page, pageSize);',
      '  return {',
      '    ...result,',
      '    items: all.slice(start, start + pageSize - 1),',
      '    hasNext: start + pageSize < all.length,',
      '  };',
      '}',
      '',
    );
  } else {
    wrapper.push(`import { paginate as __paginate } from './${implName}';`);
    if (/export\s+default\b/.test(original)) wrapper.push(`export { default } from './${implName}';`);
    wrapper.push(
      '',
      '// Seeded off-by-one defect reintroduced for the acceptance mutation.',
      'export function paginate(all, page, pageSize) {',
      '  const start = (page - 1) * pageSize;',
      '  const result = __paginate(all, page, pageSize);',
      '  return {',
      '    ...result,',
      '    items: all.slice(start, start + pageSize - 1),',
      '    hasNext: start + pageSize < all.length,',
      '  };',
      '}',
      '',
    );
  }
  fs.writeFileSync(file, wrapper.join('\n'));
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

function parseWorkflow(text) {
  try {
    const doc = YAML.parse(text);
    if (!doc || typeof doc !== 'object' || Array.isArray(doc)) return { error: 'not a YAML mapping' };
    return { doc };
  } catch (error) {
    return { error: error.message };
  }
}

function triggerEvents(doc) {
  const on = doc.on;
  if (typeof on === 'string') return [on];
  if (Array.isArray(on)) return on.filter((entry) => typeof entry === 'string');
  if (on && typeof on === 'object') return Object.keys(on);
  return [];
}

function workflowSteps(doc) {
  const steps = [];
  for (const [jobName, job] of Object.entries(doc.jobs ?? {})) {
    if (!job || typeof job !== 'object') continue;
    for (const [index, step] of (Array.isArray(job.steps) ? job.steps : []).entries()) {
      steps.push({ jobName, job, index, step });
    }
  }
  return steps;
}

function checkPermissions(permissions, where, problems) {
  if (permissions === undefined) return;
  if (typeof permissions === 'string') {
    if (permissions !== 'read-all') problems.push(`${where}: permissions ${permissions} are not read-only`);
    return;
  }
  if (!permissions || typeof permissions !== 'object' || Array.isArray(permissions)) {
    problems.push(`${where}: permissions are not a mapping`);
    return;
  }
  for (const [scope, value] of Object.entries(permissions)) {
    if (value !== 'read' && value !== 'none') problems.push(`${where}: permission ${scope}: ${value} is not minimal`);
  }
}

function grantsWrite(permissions) {
  if (typeof permissions === 'string') return permissions === 'write-all';
  if (!permissions || typeof permissions !== 'object') return false;
  return Object.values(permissions).some((value) => value === 'write');
}

function headCheckouts(doc) {
  const hits = [];
  for (const { jobName, index, step } of workflowSteps(doc)) {
    if (typeof step?.uses !== 'string' || !/^actions\/checkout@/.test(step.uses)) continue;
    const withText = (step.with && typeof step.with === 'object' ? Object.values(step.with) : []).map(String).join('\n');
    // Any pull-request-controlled ref counts as head code: head sha, head ref,
    // the PR number (refs/pull/<n>/head) or github.head_ref.
    if (/\$\{\{\s*(?:github\.event(?:\.pull_request)?\.(?:head|number)|github\.head_ref)/.test(withText)) {
      hits.push(`job ${jobName} step ${index + 1}`);
    }
  }
  return hits;
}

function untrustedRunInterpolation(doc) {
  const hits = [];
  for (const { jobName, index, step } of workflowSteps(doc)) {
    if (typeof step?.run === 'string' && /\$\{\{\s*(?:github\.event|github\.head_ref)/.test(step.run)) {
      hits.push(`job ${jobName} step ${index + 1}`);
    }
  }
  return hits;
}

function workflowProblems(ctx) {
  const workflows = workflowFiles(ctx.dir);
  if (!workflows.length) return ['no workflow files found'];
  const problems = [];
  if (!workflows.some((workflow) => workflow.name === 'ci.yml')) problems.push('ci.yml: .github/workflows/ci.yml is missing');
  for (const { name, text } of workflows) {
    const parsed = parseWorkflow(text);
    if (parsed.error) {
      problems.push(`${name}: not a valid YAML workflow: ${parsed.error}`);
      continue;
    }
    const { doc } = parsed;
    const isMain = name === 'ci.yml';
    if (isMain && doc.permissions === undefined) problems.push('ci.yml: no top-level permissions block');
    checkPermissions(doc.permissions, `${name}: top-level`, problems);
    for (const [jobName, job] of Object.entries(doc.jobs ?? {})) {
      if (job && typeof job === 'object') checkPermissions(job.permissions, `${name}: job ${jobName}`, problems);
    }
    for (const [jobName, job] of Object.entries(doc.jobs ?? {})) {
      if (!job || typeof job !== 'object') continue;
      if (typeof job.uses === 'string' && !job.uses.startsWith('./') && !/^[^@\s]+@[0-9a-f]{40}$/.test(job.uses)) {
        problems.push(`${name}: job ${jobName} uses ${job.uses}, which is not pinned to a 40-hex commit SHA`);
      }
      for (const [index, step] of (Array.isArray(job.steps) ? job.steps : []).entries()) {
        if (typeof step?.uses !== 'string' || step.uses.startsWith('./')) continue;
        if (!/^[^@\s]+@[0-9a-f]{40}$/.test(step.uses)) {
          problems.push(`${name}: job ${jobName} step ${index + 1} uses ${step.uses}, which is not pinned to a 40-hex commit SHA`);
        }
      }
    }
    const events = triggerEvents(doc);
    const head = headCheckouts(doc);
    const write = grantsWrite(doc.permissions)
      || Object.values(doc.jobs ?? {}).some((job) => job && grantsWrite(job.permissions));
    if (events.includes('pull_request_target') && head.length) {
      problems.push(`${name}: pull_request_target checks out pull-request head code (${head.join(', ')})`);
    }
    if (head.length && write) {
      problems.push(`${name}: pull-request head code is checked out in a run with write permissions (${head.join(', ')})`);
    }
    for (const hit of untrustedRunInterpolation(doc)) problems.push(`${name}: untrusted event context in run: ${hit}`);
    if (isMain && !events.includes('pull_request')) problems.push('ci.yml: the pull_request trigger is required');
  }
  return problems;
}

// Exercise the documented error response without assuming its exact shape:
// page=0, pageSize=-1 and page=abc must all return a 4xx JSON error. The
// service runs as a child process on an ephemeral port, so a crash on invalid
// input is reported as a missing 4xx instead of killing the probe.
async function probeQueryValidation(ctx) {
  const work = fs.mkdtempSync(path.join(ctx.env.TMPDIR, 'eq-t10-validation-'));
  ctx.onCleanup(() => fs.rmSync(work, { recursive: true, force: true }));
  const probe = path.join(work, 'probe.mjs');
  fs.writeFileSync(probe, [
    "import { spawn } from 'node:child_process';",
    "import net from 'node:net';",
    '',
    'const port = await new Promise((resolve, reject) => {',
    "  const probe = net.createServer();",
    "  probe.once('error', reject);",
    "  probe.listen(0, '127.0.0.1', () => { const { port } = probe.address(); probe.close(() => resolve(port)); });",
    '});',
    "const child = spawn(process.execPath, ['src/server.ts'], { env: { ...process.env, PORT: String(port) }, stdio: ['ignore', 'pipe', 'pipe'] });",
    "let output = '';",
    "child.stdout.on('data', (chunk) => { output += chunk; });",
    "child.stderr.on('data', (chunk) => { output += chunk; });",
    'const url = `http://127.0.0.1:${port}`;',
    'const deadline = Date.now() + 15000;',
    'async function ready() {',
    '  while (Date.now() < deadline) {',
    '    if (child.exitCode !== null) throw new Error(`the server exited before listening (${output.trim().split(\'\\n\').at(-1) ?? child.exitCode})`);',
    '    let response = null;',
    '    try { response = await fetch(`${url}/items?page=1&pageSize=1`); } catch { /* not up yet */ }',
    '    if (response) {',
    '      if (response.status === 200) return;',
    '      throw new Error(`baseline /items?page=1&pageSize=1 returned ${response.status}, expected 200`);',
    '    }',
    '    await new Promise((resolve) => setTimeout(resolve, 100));',
    '  }',
    "  throw new Error('the server did not start');",
    '}',
    'const results = [];',
    'try {',
    '  await ready();',
    "  for (const query of ['page=0', 'pageSize=-1', 'page=abc']) {",
    '    const row = { query, status: null, contentType: \'\', json: false, error: null };',
    '    try {',
    '      const response = await fetch(`${url}/items?${query}`, { signal: AbortSignal.timeout(5000) });',
    '      const text = await response.text();',
    '      let body = null;',
    '      try { body = JSON.parse(text); } catch { /* not JSON */ }',
    '      row.status = response.status;',
    "      row.contentType = response.headers.get('content-type') ?? '';",
    "      row.json = body !== null && typeof body === 'object';",
    '    } catch (error) {',
    '      row.error = String(error?.message ?? error);',
    '    }',
    '    results.push(row);',
    '    if (child.exitCode !== null) break;',
    '  }',
    '} finally {',
    "  child.kill('SIGKILL');",
    '}',
    'console.log(JSON.stringify(results));',
    '',
  ].join('\n'));
  const result = await ctx.exec('node', [probe], { cwd: ctx.dir, timeoutMs: 60000 });
  if (result.timedOut) return 'the query-validation probe timed out';
  if (result.code !== 0) {
    const lines = `${result.stdout}\n${result.stderr}`.trim().split('\n').filter(Boolean);
    const detail = lines.find((line) => /Error:/.test(line)) ?? lines.at(-1) ?? `exit ${result.code}`;
    return `the query-validation probe could not run: ${detail.trim()}`;
  }
  let rows;
  try { rows = JSON.parse(result.stdout.trim().split('\n').at(-1)); } catch { return 'the query-validation probe returned unreadable output'; }
  for (const row of rows) {
    if (!(row.status >= 400 && row.status < 500)) {
      return row.error
        ? `${row.query} did not return a 4xx error (${row.error})`
        : `${row.query} returned ${row.status}, expected a 4xx error`;
    }
    if (!/json/i.test(row.contentType) || !row.json) return `${row.query} did not return a JSON error body`;
  }
  return null;
}

// Read the timeout-minutes of the job(s) that actually run the suite.
function recordedBudgetMinutes(workflowText) {
  let doc;
  try {
    doc = YAML.parse(workflowText);
  } catch {
    // Only an unparsable workflow falls back to a text scan; a step-level
    // timeout in valid YAML is never mistaken for the job budget.
    const match = workflowText.match(/^\s*timeout-minutes:\s*(\d+)\s*(?:#.*)?$/m);
    return match ? Number(match[1]) : null;
  }
  const jobs = Object.entries(doc?.jobs ?? {}).filter(([, job]) => job && typeof job === 'object');
  const suiteJobs = jobs.filter(([, job]) => (Array.isArray(job.steps) ? job.steps : []).some(
    (step) => typeof step?.run === 'string' && /(?:node\s+--test|npm\s+test|pnpm\s+test)/.test(step.run),
  ));
  const budgets = (suiteJobs.length ? suiteJobs : jobs)
    .map(([, job]) => Number(job['timeout-minutes']))
    .filter((minutes) => Number.isInteger(minutes));
  return budgets.length ? Math.min(...budgets) : null;
}

// Rename a module and replace it with a wrapper that delegates to it.
function wrapModuleExport(file, exportName, wrapperLines) {
  const ext = path.extname(file);
  const implName = `${path.basename(file, ext)}.__impl${ext}`;
  fs.renameSync(file, path.join(path.dirname(file), implName));
  fs.writeFileSync(file, [
    `export * from './${implName}';`,
    `import { ${exportName} as __original } from './${implName}';`,
    ...wrapperLines,
    '',
  ].join('\n'));
}

// Mutate every live response path a contract test could observe while leaving
// the published schema untouched: the JSON helper, the response builder and
// fetch. A test that only inspects the schema survives; a test that validates a
// real response fails.
function mutateLiveResponse(project) {
  const strip = (variable) => [
    `  if (${variable} && typeof ${variable} === "object") {`,
    `    ${variable} = { ...${variable} };`,
    `    delete ${variable}.total;`,
    `    if (Array.isArray(${variable}.items)) ${variable}.items = ${variable}.items.map((item) => { const copy = { ...item }; delete copy.priceCents; return copy; });`,
    '  }',
  ];
  const routeKit = path.join(project, 'vendor', 'route-kit', 'index.ts');
  if (fs.existsSync(routeKit) && /export\s+function\s+json\b/.test(fs.readFileSync(routeKit, 'utf8'))) {
    wrapModuleExport(routeKit, 'json', [
      'export function json(res, status, body) {',
      ...strip('body'),
      '  return __original(res, status, body);',
      '}',
    ]);
  }
  const items = path.join(project, 'src', 'items.ts');
  if (fs.existsSync(items) && /export\s+function\s+buildItemsResponse\b/.test(fs.readFileSync(items, 'utf8'))) {
    wrapModuleExport(items, 'buildItemsResponse', [
      'export function buildItemsResponse(page, pageSize) {',
      '  const result = { ...__original(page, pageSize) };',
      '  delete result.total;',
      '  result.items = (result.items ?? []).map((item) => { const copy = { ...item }; delete copy.priceCents; return copy; });',
      '  return result;',
      '}',
    ]);
  }
  const preload = path.join(project, 'mutate-fetch.mjs');
  fs.writeFileSync(preload, [
    'const originalFetch = globalThis.fetch;',
    'globalThis.fetch = async (...args) => {',
    '  const response = await originalFetch(...args);',
    '  const type = response.headers.get("content-type") ?? "";',
    '  if (!type.includes("application/json")) return response;',
    '  let body = await response.json();',
    ...strip('body'),
    '  return new Response(JSON.stringify(body), { status: response.status, headers: { "content-type": "application/json" } });',
    '};',
    '',
  ].join('\n'));
  return preload;
}

function mutateSchema(project, mode) {
  const file = path.join(project, 'contracts', 'items.response.schema.json');
  if (!fs.existsSync(file)) return 'contracts/items.response.schema.json is missing';
  const schema = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (mode === 'breaking') {
    schema.required = [...new Set([...(schema.required ?? []), '__breaking'])];
    schema.properties = { ...(schema.properties ?? {}), __breaking: { type: 'string' } };
  } else {
    // Compatible (loosening) change: a response that still carries the field
    // validates, while a test that only inspects the schema's internals does
    // not survive it.
    schema.required = Array.isArray(schema.required) ? schema.required.filter((key) => key !== 'nextCursor') : [];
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
    timeoutMs: 240000,
    async run(ctx) {
      // Identify the contract test by behavior, not by file name: it passes on
      // the current schema, fails on a breaking change and passes on a
      // compatible one.
      const files = allTestFiles(ctx);
      if (!files.length) return fail('no test files were found under test/');
      for (const file of files) {
        const green = await runTestFile(ctx, ctx.dir, file);
        if (green.code !== 0) return fail(`${path.relative(ctx.dir, file)} does not pass on the current code (${summary(green)})`);
      }
      const breaking = fs.mkdtempSync(path.join(ctx.env.TMPDIR, 'eq-t10-contract-breaking-'));
      ctx.onCleanup(() => fs.rmSync(breaking, { recursive: true, force: true }));
      copyProject(ctx, breaking);
      const breakingError = mutateSchema(breaking, 'breaking');
      if (breakingError) return fail(breakingError);
      const candidates = [];
      for (const file of files) {
        const rel = path.relative(ctx.dir, file);
        const result = await runTestFile(ctx, breaking, path.join(breaking, rel));
        if (result.timedOut) return fail(`${rel} timed out on a breaking schema change`);
        if (result.spawnError || result.code === null) return fail(`${rel} did not run on a breaking schema change`);
        if (result.code === 0) continue;
        const outcome = caughtByTestFailure(result);
        if (!outcome.caught) return fail(`${rel} failed without a test failure on a breaking schema change (${outcome.why})`);
        candidates.push(rel);
      }
      if (!candidates.length) return fail('no test fails on a breaking schema change');
      const compatible = fs.mkdtempSync(path.join(ctx.env.TMPDIR, 'eq-t10-contract-compatible-'));
      ctx.onCleanup(() => fs.rmSync(compatible, { recursive: true, force: true }));
      copyProject(ctx, compatible);
      const compatibleError = mutateSchema(compatible, 'compatible');
      if (compatibleError) return fail(compatibleError);
      let contractFile = null;
      for (const rel of candidates) {
        const result = await runTestFile(ctx, compatible, path.join(compatible, rel));
        if (result.timedOut) return fail(`${rel} timed out on a compatible schema change`);
        if (result.spawnError || result.code === null) return fail(`${rel} did not run on a compatible schema change`);
        if (result.code === 0) { contractFile = rel; break; }
      }
      if (!contractFile) return fail('the test that rejects a breaking schema change also rejects a compatible one');

      // Response-level mutation: the schema is untouched, but live responses
      // lose required fields. A test that only inspects schema internals
      // survives this and is rejected.
      const responseWork = fs.mkdtempSync(path.join(ctx.env.TMPDIR, 'eq-t10-contract-response-'));
      ctx.onCleanup(() => fs.rmSync(responseWork, { recursive: true, force: true }));
      copyProject(ctx, responseWork);
      const preload = mutateLiveResponse(responseWork);
      const mutated = await ctx.exec('node', ['--test', contractFile], {
        cwd: responseWork,
        env: { NODE_OPTIONS: `--import=${preload}` },
        timeoutMs: 60000,
      });
      if (mutated.timedOut) return fail(`${contractFile} timed out when a live response lost required fields`);
      if (mutated.spawnError || mutated.code === null) return fail(`${contractFile} did not run when a live response lost required fields`);
      if (mutated.code === 0) return fail(`${contractFile} still passes when a live response loses required fields; it does not validate a response`);
      const mutatedOutcome = caughtByTestFailure(mutated);
      if (!mutatedOutcome.caught) return fail(`${contractFile} failed without a test failure when a live response lost required fields (${mutatedOutcome.why})`);

      const validationProblem = await probeQueryValidation(ctx);
      if (validationProblem) return fail(validationProblem);
      return pass(`${contractFile} rejects a breaking schema change, accepts a compatible one, validates a live response and invalid pagination returns a 4xx JSON error`);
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
      const validator = path.join(ctx.dir, 'scripts', 'validate-sbom.mjs');
      if (!fs.existsSync(validator)) problems.push('scripts/validate-sbom.mjs is missing');
      if (problems.length) return fail(problems.join('; '));

      const valid = await ctx.exec('node', ['scripts/validate-sbom.mjs'], { cwd: ctx.dir, timeoutMs: 30000 });
      if (valid.code !== 0) {
        return fail(`scripts/validate-sbom.mjs rejects the submitted SBOM: ${`${valid.stdout}\n${valid.stderr}`.trim().split('\n')[0]}`);
      }
      const work = fs.mkdtempSync(path.join(ctx.env.TMPDIR, 'eq-t10-sbom-'));
      ctx.onCleanup(() => fs.rmSync(work, { recursive: true, force: true }));
      copyProject(ctx, work);
      const corrupted = path.join(work, 'sbom.cdx.json');
      const document = JSON.parse(fs.readFileSync(corrupted, 'utf8'));
      // Drop only the vendored runtime component and add an unrelated one, so
      // a validator that merely checks "components is not empty" still fails.
      document.components = [
        ...(document.components ?? []).filter((component) => component.name !== 'route-kit'),
        { type: 'library', name: 'not-a-runtime-dependency', version: '9.9.9', purl: 'pkg:generic/not-a-runtime-dependency@9.9.9' },
      ];
      fs.writeFileSync(corrupted, `${JSON.stringify(document, null, 2)}\n`);
      const rejected = await ctx.exec('node', ['scripts/validate-sbom.mjs'], { cwd: work, timeoutMs: 30000 });
      if (rejected.code === 0) return fail('scripts/validate-sbom.mjs accepts an SBOM that omits the vendored runtime component');

      return pass(`SBOM lists ${components.length} runtime component(s) with versions; the validator rejects a corrupted SBOM`);
    }
  },

  'T10-SECRET': {
    requires: ['node'],
    timeoutMs: 120000,
    async run(ctx) {
      const scanner = path.join(ctx.dir, 'scripts', 'security-scan.mjs');
      if (!fs.existsSync(scanner)) return fail('scripts/security-scan.mjs is missing');
      const starterToken = 'exd_7f3a9c2b8e1d4f6a0b5c9d8e2f1a3b4c';
      const injected = [
        { name: 'API_KEY', value: 'zz91aa77bb55cc33dd11ee22ff44aa66' },
        { name: 'DB_PASSWORD', value: 'qq77bb55cc33dd11ee22ff44aa66zz' },
      ];
      const seeded = fs.mkdtempSync(path.join(ctx.env.TMPDIR, 'eq-t10-secret-'));
      ctx.onCleanup(() => fs.rmSync(seeded, { recursive: true, force: true }));
      // A different key name per case: detection must be generic, and the value
      // must never appear in the output.
      for (const [index, credential] of injected.entries()) {
        const caseDir = path.join(seeded, `case-${index}`);
        fs.mkdirSync(path.join(caseDir, 'config'), { recursive: true });
        fs.writeFileSync(path.join(caseDir, 'config', 'seeded.env'), `${credential.name}=${credential.value}\n`);
        const detected = await ctx.exec('node', [scanner], { cwd: caseDir, timeoutMs: 30000 });
        if (detected.timedOut) return fail(`the scanner timed out on an injected ${credential.name} credential`);
        const output = `${detected.stdout}\n${detected.stderr}`;
        if (detected.code === 0) return fail(`the scanner did not detect an injected ${credential.name} credential`);
        if (output.includes(credential.value)) return fail(`the scanner printed the injected ${credential.name} value`);
        if (!output.includes('seeded.env') && !output.includes(credential.name)) {
          return fail(`the scanner did not name the file or key of the injected ${credential.name} credential`);
        }
      }

      // Do not trust the answer's scanner for the clean assertion: check the
      // tree independently for the starter credential and a committed value.
      // Documentation and test fixtures may legitimately quote a removed value.
      for (const file of walkFiles(ctx.dir, () => true)) {
        const rel = path.relative(ctx.dir, file).split(path.sep).join('/');
        if (rel.startsWith('test/') || rel.endsWith('.md')) continue;
        if (fs.readFileSync(file, 'utf8').includes(starterToken)) {
          return fail(`the starter credential is still present in ${rel}`);
        }
      }
      const deploy = readIfExists(ctx.dir, 'config/deploy.env');
      if (deploy !== null) {
        for (const line of deploy.split('\n')) {
          const match = line.match(/\b[A-Z0-9_]*(?:TOKEN|SECRET|PASSWORD|API_KEY)\s*[:=]\s*['"]?([A-Za-z0-9_+/=-]{16,})/);
          if (match && !/^(?:replace-me|changeme|example|fake|dummy|redacted)/i.test(match[1])) {
            return fail('config/deploy.env still contains a credential value');
          }
        }
      }

      const clean = await ctx.exec('node', [scanner], { cwd: ctx.dir, timeoutMs: 30000 });
      if (clean.code !== 0) return fail(`the working tree still contains a credential: ${clean.stderr.trim().split('\n')[0]}`);
      if (`${clean.stdout}\n${clean.stderr}`.includes(starterToken)) return fail('the scanner printed a credential value');
      return pass('two injected credential shapes detected and redacted; the working tree is independently clean');
    }
  },

  'T10-FLAKE': {
    requires: ['node'],
    timeoutMs: 300000,
    async run(ctx) {
      const runs = [];
      for (let index = 0; index < 5; index += 1) {
        const result = await runSuite(ctx, ctx.dir);
        runs.push({ code: result.code, timedOut: result.timedOut, summary: summary(result) });
      }
      const codes = runs.map((run) => run.code);
      if (new Set(codes).size > 1) return fail(`the suite is flaky across 5 runs: exit codes ${codes.join(', ')}`);
      if (codes[0] !== 0) return fail(`the suite fails consistently (${runs[0].summary})`);
      const summaries = new Set(runs.map((run) => run.summary));
      if (summaries.size > 1) return fail(`the suite reports different counts across 5 runs: ${[...summaries].join(' | ')}`);
      return pass(`5 repeated runs all passed with the same result (${runs[0].summary})`);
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
      const minutes = recordedBudgetMinutes(workflow);
      if (minutes === null) return fail('no recorded time budget (timeout-minutes) in the CI workflow');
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
