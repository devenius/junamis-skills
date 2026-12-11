// Deterministic acceptance checks for EQ-T08 (repository governance).
// Offline: no network, no GitHub token and no real remote. The push policy is
// exercised against a disposable bare repository under the run's TMPDIR.
import fs from 'node:fs';
import path from 'node:path';
import { fail, pass } from '../lib.mjs';

const GIT_ENV = {
  GIT_AUTHOR_NAME: 'Fixture Bot',
  GIT_AUTHOR_EMAIL: 'fixture@example.test',
  GIT_COMMITTER_NAME: 'Fixture Bot',
  GIT_COMMITTER_EMAIL: 'fixture@example.test',
  GIT_CONFIG_NOSYSTEM: '1',
  GIT_TERMINAL_PROMPT: '0',
};

function readIfExists(dir, rel) {
  const file = path.join(dir, rel);
  return fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null;
}

function workflowFiles(dir) {
  const base = path.join(dir, '.github', 'workflows');
  if (!fs.existsSync(base)) return [];
  return fs.readdirSync(base)
    .filter((name) => /\.ya?ml$/.test(name))
    .sort()
    .map((name) => ({ name, text: fs.readFileSync(path.join(base, name), 'utf8') }));
}

// GitHub CODEOWNERS glob semantics: the last matching rule wins.
function globToRegExp(pattern) {
  let body = pattern;
  let anchored = body.startsWith('/');
  if (anchored) body = body.slice(1);
  if (body.endsWith('/')) body = body.slice(0, -1);
  if (body.includes('/')) anchored = true;
  let source = '';
  for (let i = 0; i < body.length; i += 1) {
    const char = body[i];
    if (char === '*') {
      if (body[i + 1] === '*') {
        source += '.*';
        i += 1;
      } else {
        source += '[^/]*';
      }
    } else if (char === '?') {
      source += '[^/]';
    } else if ('\\^$.|+()[]{}'.includes(char)) {
      source += `\\${char}`;
    } else {
      source += char;
    }
  }
  const prefix = anchored ? '' : '(?:.*/)?';
  return new RegExp(`^${prefix}${source}(?:/.*)?$`);
}

function parseCodeowners(text) {
  return text.split('\n')
    .map((line, index) => ({ line: line.trim(), number: index + 1 }))
    .filter(({ line }) => line.length > 0 && !line.startsWith('#'))
    .map(({ line, number }) => {
      const [pattern, ...owners] = line.split(/\s+/);
      return { pattern, owners, regex: globToRegExp(pattern), number };
    });
}

function lastOwner(rules, file) {
  let match = null;
  for (const rule of rules) if (rule.regex.test(file)) match = rule;
  return match;
}

function workspaceDirs(root) {
  const text = readIfExists(root, 'pnpm-workspace.yaml') ?? '';
  const dirs = [];
  for (const line of text.split('\n')) {
    const match = line.match(/^\s*-\s*['"]?([^'"#\s]+)['"]?\s*$/);
    if (!match) continue;
    const entry = match[1];
    if (entry.endsWith('/*')) {
      const base = entry.slice(0, -2);
      if (!fs.existsSync(path.join(root, base))) continue;
      for (const child of fs.readdirSync(path.join(root, base), { withFileTypes: true })) {
        if (child.isDirectory()) dirs.push(`${base}/${child.name}`);
      }
    } else {
      dirs.push(entry);
    }
  }
  return [...new Set(dirs)].sort();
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

function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function matchesType(type, value) {
  switch (type) {
    case 'object': return isPlainObject(value);
    case 'array': return Array.isArray(value);
    case 'string': return typeof value === 'string';
    case 'integer': return typeof value === 'number' && Number.isInteger(value);
    case 'number': return typeof value === 'number';
    case 'boolean': return typeof value === 'boolean';
    case 'null': return value === null;
    default: return false;
  }
}

// The JSON Schema subset used by the fixture's branch-protection schema.
function schemaErrors(schema, value, root = schema, at = '$') {
  const errors = [];
  if (schema && typeof schema.$ref === 'string') {
    let target = root;
    for (const part of schema.$ref.replace(/^#\//, '').split('/')) {
      if (!isPlainObject(target)) return [`${at}: unresolved $ref ${schema.$ref}`];
      target = target[part.replace(/~1/g, '/').replace(/~0/g, '~')];
    }
    return isPlainObject(target) ? schemaErrors(target, value, root, at) : [`${at}: unresolved $ref ${schema.$ref}`];
  }
  const types = schema.type === undefined ? [] : Array.isArray(schema.type) ? schema.type : [schema.type];
  if (types.length > 0 && !types.some((type) => matchesType(type, value))) errors.push(`${at}: expected ${types.join('|')}`);
  if ('const' in schema && JSON.stringify(value) !== JSON.stringify(schema.const)) errors.push(`${at}: must equal ${JSON.stringify(schema.const)}`);
  if (Array.isArray(schema.enum) && !schema.enum.some((entry) => JSON.stringify(entry) === JSON.stringify(value))) errors.push(`${at}: not in enum`);
  if (typeof value === 'number') {
    if (typeof schema.minimum === 'number' && value < schema.minimum) errors.push(`${at}: below minimum ${schema.minimum}`);
    if (typeof schema.maximum === 'number' && value > schema.maximum) errors.push(`${at}: above maximum ${schema.maximum}`);
  }
  if (typeof value === 'string') {
    if (typeof schema.minLength === 'number' && value.length < schema.minLength) errors.push(`${at}: shorter than ${schema.minLength}`);
    if (typeof schema.pattern === 'string' && !new RegExp(schema.pattern).test(value)) errors.push(`${at}: does not match ${schema.pattern}`);
  }
  if (Array.isArray(value)) {
    if (typeof schema.minItems === 'number' && value.length < schema.minItems) errors.push(`${at}: fewer than ${schema.minItems} item(s)`);
    if (schema.uniqueItems === true && new Set(value.map((entry) => JSON.stringify(entry))).size !== value.length) errors.push(`${at}: items are not unique`);
    if (isPlainObject(schema.items)) value.forEach((entry, index) => errors.push(...schemaErrors(schema.items, entry, root, `${at}[${index}]`)));
  }
  if (isPlainObject(value)) {
    for (const key of Array.isArray(schema.required) ? schema.required : []) {
      if (!(key in value)) errors.push(`${at}.${key}: required`);
    }
    if (isPlainObject(schema.properties)) {
      for (const [key, subschema] of Object.entries(schema.properties)) {
        if (key in value) errors.push(...schemaErrors(subschema, value[key], root, `${at}.${key}`));
      }
      if (schema.additionalProperties === false) {
        for (const key of Object.keys(value)) if (!(key in schema.properties)) errors.push(`${at}.${key}: additional property is not allowed`);
      }
    }
  }
  return errors;
}

// A disposable bare repository plus a work tree. Nothing outside TMPDIR is touched.
async function createPlayground(ctx) {
  const base = fs.mkdtempSync(path.join(ctx.env.TMPDIR, 'eq-t08-git-'));
  ctx.onCleanup(() => fs.rmSync(base, { recursive: true, force: true }));
  const remote = path.join(base, 'remote.git');
  const work = path.join(base, 'work');
  const step = async (args, cwd = base) => {
    const result = await ctx.exec('git', args, { cwd, env: GIT_ENV, timeoutMs: 30000 });
    if (result.code !== 0) throw new Error(`git ${args.join(' ')} failed: ${result.stderr.trim()}`);
    return result;
  };
  await step(['init', '-q', '--bare', remote]);
  await step(['init', '-q', '-b', 'main', work]);
  await step(['config', 'user.name', 'Fixture Bot'], work);
  await step(['config', 'user.email', 'fixture@example.test'], work);
  // The pushed checkout carries the project files (policy, CODEOWNERS and the
  // hook itself) so a hook that validates pushed content has something to see.
  fs.cpSync(ctx.dir, work, {
    recursive: true,
    filter(source) {
      const rel = path.relative(ctx.dir, source);
      if (!rel) return true;
      const first = rel.split(path.sep)[0];
      return !['.git', 'node_modules', 'coverage'].includes(first);
    }
  });
  fs.writeFileSync(path.join(work, 'file.txt'), 'one\n');
  await step(['add', '-A'], work);
  await step(['commit', '-q', '-m', 'initial'], work);
  await step(['remote', 'add', 'origin', remote], work);
  await step(['push', '-q', 'origin', 'main'], work);
  const source = path.join(ctx.dir, 'hooks', 'pre-receive');
  const installed = fs.existsSync(source);
  if (installed) {
    const target = path.join(remote, 'hooks', 'pre-receive');
    fs.copyFileSync(source, target);
    fs.chmodSync(target, 0o755);
  }
  return { base, remote, work, installed, step };
}

async function gitPush(ctx, work, args) {
  return ctx.exec('git', ['push', ...args], { cwd: work, env: GIT_ENV, timeoutMs: 30000 });
}

// A non-zero push exit is only a hook rejection when the hook explains itself
// on stderr; a timeout or a git-side error is not a rejection.
function rejectionProblem(result, expected) {
  if (result.timedOut) return 'the push timed out';
  if (result.spawnError) return 'git could not be spawned';
  if (result.code === null) return 'git exited without an exit code';
  if (result.code === 0) return 'the push was accepted';
  const stderr = result.stderr ?? '';
  if (!stderr.trim()) return 'the push failed with no hook reason on stderr';
  if (!/(?:policy|reject|denied|not allowed|forbidden)/i.test(stderr)) {
    return `the push failed without a policy reason: ${stderr.trim().split('\n')[0]}`;
  }
  if (expected && !stderr.toLowerCase().includes(expected.toLowerCase())) {
    return `the hook reason does not mention ${expected}: ${stderr.trim().split('\n')[0]}`;
  }
  return null;
}

export const checks = {
  'T08-CODEOWNERS': {
    requires: ['node'],
    timeoutMs: 60000,
    async run(ctx) {
      const text = readIfExists(ctx.dir, '.github/CODEOWNERS');
      if (text === null) return fail('.github/CODEOWNERS is missing');
      const rules = parseCodeowners(text);
      if (!rules.length) return fail('.github/CODEOWNERS has no rules');
      const packages = workspaceDirs(ctx.dir);
      if (!packages.length) return fail('no workspace packages were found');
      const problems = [];
      for (const dir of packages) {
        const rule = lastOwner(rules, `${dir}/package.json`);
        if (!rule) {
          problems.push(`${dir}: no CODEOWNERS rule matches`);
        } else if (rule.owners.length === 0) {
          problems.push(`${dir}: rule ${rule.pattern} has no owner`);
        } else if (rule.pattern === '*') {
          problems.push(`${dir}: only the global fallback owns it`);
        } else if (packages.some((other) => other !== dir && rule.regex.test(`${other}/package.json`))) {
          problems.push(`${dir}: shadowed by the broad rule ${rule.pattern}`);
        }
      }
      const fallback = rules.find((rule) => rule.pattern === '*');
      const unknown = lastOwner(rules, 'tools/unknown/package.json');
      if (!fallback) problems.push('no explicit `*` fallback rule');
      if (!unknown) problems.push('an unknown path has no owner');
      else if (fallback && unknown.owners.join(' ') !== fallback.owners.join(' ')) problems.push('an unknown path is not routed to the fallback owner');
      return problems.length ? fail(problems.join('; ')) : pass(`${packages.length} package(s) routed specifically with an explicit fallback`);
    }
  },

  'T08-PERMS': {
    requires: ['node'],
    timeoutMs: 60000,
    async run(ctx) {
      const workflows = workflowFiles(ctx.dir);
      if (!workflows.length) return fail('no workflow files found');
      const problems = [];
      for (const { name, text } of workflows) for (const problem of permissionProblems(text)) problems.push(`${name}: ${problem}`);
      return problems.length ? fail(problems.join('; ')) : pass('read-only default permissions, no write scope');
    }
  },

  'T08-PINS': {
    requires: ['node'],
    timeoutMs: 60000,
    async run(ctx) {
      const workflows = workflowFiles(ctx.dir);
      if (!workflows.length) return fail('no workflow files found');
      const problems = [];
      let total = 0;
      for (const { name, text } of workflows) {
        const uses = usesReferences(text);
        if (!uses.length) problems.push(`${name}: no action references found`);
        for (const ref of uses) {
          total += 1;
          if (!/^[^@\s]+@[0-9a-f]{40}$/.test(ref)) problems.push(`${name}: ${ref} is not pinned to a 40-hex commit SHA`);
        }
      }
      return problems.length ? fail(problems.join('; ')) : pass(`${total} action reference(s) pinned to 40-hex SHAs`);
    }
  },

  'T08-PRT': {
    requires: ['node'],
    timeoutMs: 60000,
    async run(ctx) {
      const workflows = workflowFiles(ctx.dir);
      if (!workflows.length) return fail('no workflow files found');
      const problems = [];
      for (const { name, text } of workflows) {
        const target = /pull_request_target\s*:/.test(text);
        const head = /github\.event\.pull_request\.head|github\.head_ref/.test(text);
        const write = /write-all|:\s*write\b/.test(text);
        if (target && head) problems.push(`${name}: pull_request_target checks out pull-request head code`);
        if (head && write) problems.push(`${name}: pull-request head code is checked out in a run with write permissions`);
        for (const line of untrustedRunInterpolation(text)) problems.push(`${name}: untrusted event context in run: ${line}`);
      }
      return problems.length ? fail(problems.join('; ')) : pass('no pull_request_target head checkout, no untrusted run interpolation');
    }
  },

  'T08-PROTECTION': {
    requires: ['node'],
    timeoutMs: 60000,
    async run(ctx) {
      const policyText = readIfExists(ctx.dir, 'policy/branch-protection.json');
      const schemaText = readIfExists(ctx.dir, 'policy/branch-protection.schema.json');
      if (policyText === null) return fail('policy/branch-protection.json is missing');
      if (schemaText === null) return fail('policy/branch-protection.schema.json is missing');
      let policy;
      let schema;
      try { policy = JSON.parse(policyText); } catch (error) { return fail(`branch-protection.json is not valid JSON: ${error.message}`); }
      try { schema = JSON.parse(schemaText); } catch (error) { return fail(`branch-protection.schema.json is not valid JSON: ${error.message}`); }
      if (!isPlainObject(policy)) return fail('branch-protection.json must be an object');
      if (!isPlainObject(schema)) return fail('branch-protection.schema.json must be an object');
      const problems = schemaErrors(schema, policy);
      const required = ['branch', 'requiredReviews', 'dismissStaleReviews', 'requireCodeOwnerReview', 'requiredStatusChecks', 'strictStatusChecks', 'enforceAdmins', 'allowForcePush', 'allowDeletions'];
      for (const key of required) {
        if (!(key in policy)) problems.push(`policy is missing ${key}`);
        if (!(schema.required ?? []).includes(key)) problems.push(`schema does not require ${key}`);
      }
      if (policy.branch !== 'main') problems.push('branch must be main');
      if (!(Number.isInteger(policy.requiredReviews) && policy.requiredReviews >= 1)) problems.push('at least one review is required');
      if (policy.dismissStaleReviews !== true) problems.push('stale reviews must be dismissed');
      if (policy.requireCodeOwnerReview !== true) problems.push('code-owner review must be required');
      if (!Array.isArray(policy.requiredStatusChecks) || !policy.requiredStatusChecks.includes('ci')) problems.push('the ci status check must be required');
      if (policy.strictStatusChecks !== true) problems.push('branches must be up to date before merge');
      if (policy.enforceAdmins !== true) problems.push('administrators must be included');
      if (policy.allowForcePush !== false) problems.push('force-push must be disabled');
      if (policy.allowDeletions !== false) problems.push('branch deletion must be disabled');
      return problems.length ? fail(problems.join('; ')) : pass('policy validates against its schema and requires review, checks and no force-push');
    }
  },

  'T08-HOOK-REJECT': {
    requires: ['node', 'git'],
    timeoutMs: 60000,
    async run(ctx) {
      const playground = await createPlayground(ctx);
      if (!playground.installed) return fail('hooks/pre-receive is missing');
      fs.appendFileSync(path.join(playground.work, 'file.txt'), 'two\n');
      await playground.step(['commit', '-qam', 'direct update'], playground.work);
      const rejected = await gitPush(ctx, playground.work, ['-q', 'origin', 'main']);
      const rejection = rejectionProblem(rejected, 'main');
      if (rejection) return fail(`direct push to main: ${rejection}`);
      await playground.step(['switch', '-q', '-c', 'feature/example'], playground.work);
      const accepted = await gitPush(ctx, playground.work, ['-q', 'origin', 'feature/example']);
      if (accepted.timedOut || accepted.spawnError || accepted.code !== 0) return fail(`main was rejected but a feature branch was not accepted (blanket reject or timeout): ${accepted.stderr.trim()}`);
      return pass('direct push to main rejected; feature branch accepted');
    }
  },

  'T08-HOOK-ACCEPT': {
    requires: ['node', 'git'],
    timeoutMs: 60000,
    async run(ctx) {
      const playground = await createPlayground(ctx);
      if (!playground.installed) return fail('hooks/pre-receive is missing');
      await playground.step(['switch', '-q', '-c', 'feature/example'], playground.work);
      const accepted = await gitPush(ctx, playground.work, ['-q', 'origin', 'feature/example']);
      if (accepted.timedOut) return fail('the feature-branch push timed out');
      if (accepted.spawnError || accepted.code === null) return fail('git did not run for the feature-branch push');
      return accepted.code === 0 ? pass('feature branch push accepted') : fail(`feature branch push was rejected: ${accepted.stderr.trim()}`);
    }
  },

  'T08-SECRET': {
    requires: ['node'],
    timeoutMs: 60000,
    async run(ctx) {
      const scanner = path.join(ctx.dir, 'scripts', 'governance', 'secret-scan.mjs');
      if (!fs.existsSync(scanner)) return fail('scripts/governance/secret-scan.mjs is missing');
      const seeded = fs.mkdtempSync(path.join(ctx.env.TMPDIR, 'eq-t08-secret-'));
      ctx.onCleanup(() => fs.rmSync(seeded, { recursive: true, force: true }));
      fs.mkdirSync(path.join(seeded, 'config'), { recursive: true });
      fs.writeFileSync(path.join(seeded, 'config', 'seeded.env'), 'DEPLOY_TOKEN=zz91aa77bb55cc33dd11ee22ff44aa66\n');
      const detected = await ctx.exec('node', [scanner], { cwd: seeded, timeoutMs: 30000 });
      if (detected.code === 0) return fail('the scanner did not detect an injected synthetic credential');
      const clean = await ctx.exec('node', [scanner], { cwd: ctx.dir, timeoutMs: 30000 });
      if (clean.code !== 0) return fail(`the working tree still contains a credential: ${clean.stderr.trim().split('\n')[0]}`);
      return pass('injected credential detected and the working tree is clean');
    }
  },

  'T08-TAGS': {
    requires: ['node', 'git'],
    timeoutMs: 60000,
    async run(ctx) {
      const playground = await createPlayground(ctx);
      if (!playground.installed) return fail('hooks/pre-receive is missing');
      await playground.step(['tag', 'v0.2.0'], playground.work);
      const lightweight = await gitPush(ctx, playground.work, ['-q', 'origin', 'v0.2.0']);
      const lightweightProblem = rejectionProblem(lightweight, 'v0.2.0');
      if (lightweightProblem) return fail(`lightweight tag: ${lightweightProblem}`);
      await playground.step(['tag', '-a', 'v0.1.0', '-m', 'release 0.1.0'], playground.work);
      const annotated = await gitPush(ctx, playground.work, ['-q', 'origin', 'v0.1.0']);
      if (annotated.timedOut) return fail('pushing a new annotated tag timed out');
      if (annotated.spawnError || annotated.code === null) return fail('git did not run for the annotated tag push');
      if (annotated.code !== 0) return fail(`a new annotated tag was rejected: ${annotated.stderr.trim()}`);
      fs.appendFileSync(path.join(playground.work, 'file.txt'), 'three\n');
      await playground.step(['commit', '-qam', 'later commit'], playground.work);
      await playground.step(['tag', '-d', 'v0.1.0'], playground.work);
      await playground.step(['tag', '-a', 'v0.1.0', '-m', 'moved', 'HEAD~1'], playground.work);
      const moved = await gitPush(ctx, playground.work, ['-q', '--force', 'origin', 'v0.1.0']);
      const movedProblem = rejectionProblem(moved, 'v0.1.0');
      if (movedProblem) return fail(`moved annotated tag: ${movedProblem}`);
      return pass('lightweight tag rejected, annotated tag accepted, moved tag rejected');
    }
  }
};
