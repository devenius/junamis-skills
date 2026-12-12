// Deterministic acceptance checks for EQ-T08 (repository governance).
// Offline: no network, no GitHub token and no real remote. The push policy is
// exercised against a disposable bare repository under the run's TMPDIR.
import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';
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

// The schema filename is not part of the contract: every JSON document beside
// the policy is a candidate, and one that requires all fields and validates the
// policy is accepted.
function policySchemaCandidates(dir) {
  const policyDir = path.join(dir, 'policy');
  if (!fs.existsSync(policyDir)) return [];
  return fs.readdirSync(policyDir)
    .filter((name) => /\.json$/i.test(name) && name !== 'branch-protection.json')
    .sort()
    .flatMap((name) => {
      try {
        const value = JSON.parse(fs.readFileSync(path.join(policyDir, name), 'utf8'));
        return isPlainObject(value) ? [{ rel: `policy/${name}`, value }] : [];
      } catch {
        return [];
      }
    });
}

function workflowFiles(dir) {
  const base = path.join(dir, '.github', 'workflows');
  if (!fs.existsSync(base)) return [];
  return fs.readdirSync(base)
    .filter((name) => /\.ya?ml$/.test(name))
    .sort()
    .map((name) => {
      const text = fs.readFileSync(path.join(base, name), 'utf8');
      try {
        const doc = YAML.parse(text);
        return isPlainObject(doc)
          ? { name, text, doc, error: null }
          : { name, text, doc: null, error: 'the workflow is not a YAML mapping' };
      } catch (error) {
        return { name, text, doc: null, error: `invalid YAML: ${error.message}` };
      }
    });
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

function visitObjects(node, visit) {
  if (Array.isArray(node)) {
    for (const item of node) visitObjects(item, visit);
    return;
  }
  if (!isPlainObject(node)) return;
  visit(node);
  for (const value of Object.values(node)) visitObjects(value, visit);
}

function triggerNames(doc) {
  const on = doc.on;
  if (typeof on === 'string') return [on];
  if (Array.isArray(on)) return on.filter((entry) => typeof entry === 'string');
  if (isPlainObject(on)) return Object.keys(on);
  return [];
}

function permissionBlocks(doc) {
  const blocks = [];
  if (doc.permissions !== undefined) blocks.push({ where: 'top-level', value: doc.permissions });
  for (const [name, job] of Object.entries(isPlainObject(doc.jobs) ? doc.jobs : {})) {
    if (isPlainObject(job) && job.permissions !== undefined) blocks.push({ where: `job ${name}`, value: job.permissions });
  }
  return blocks;
}

function permissionProblems(doc) {
  const problems = [];
  const blocks = permissionBlocks(doc);
  if (!blocks.some((block) => block.where === 'top-level')) problems.push('no top-level permissions block');
  for (const { where, value } of blocks) {
    if (typeof value === 'string') {
      if (value !== 'read-all') problems.push(`${where} permissions are not read-only: ${value}`);
      continue;
    }
    if (!isPlainObject(value)) {
      problems.push(`${where} permissions must be a mapping or a string`);
      continue;
    }
    for (const [scope, level] of Object.entries(value)) {
      if (level !== 'read' && level !== 'none') problems.push(`${where} permission ${scope}: ${level} is not minimal`);
    }
  }
  return problems;
}

function hasWritePermissions(doc) {
  return permissionBlocks(doc).some(({ value }) => {
    if (value === 'write-all') return true;
    return isPlainObject(value) && Object.values(value).some((level) => level === 'write' || level === 'write-all');
  });
}

function actionReferences(doc) {
  const refs = [];
  visitObjects(doc, (node) => {
    if (typeof node.uses === 'string') refs.push(node.uses);
  });
  return refs;
}

function runScripts(doc) {
  const runs = [];
  visitObjects(doc, (node) => {
    if (typeof node.run === 'string') runs.push(node.run);
  });
  return runs;
}

function untrustedRunInterpolation(doc) {
  const hits = [];
  for (const run of runScripts(doc)) {
    for (const line of run.split('\n')) {
      if (/\$\{\{\s*(?:github\.event|github\.head_ref|inputs\.)/.test(line)) hits.push(line.trim());
    }
  }
  return hits;
}

function checkoutSteps(doc) {
  const steps = [];
  visitObjects(doc, (node) => {
    if (typeof node.uses === 'string' && /^actions\/checkout(?:@|$)/i.test(node.uses)) steps.push(node);
  });
  return steps;
}

// Only a checkout step's inputs can check out pull-request head code. Passing
// github.head_ref through env: is not a checkout.
function headCheckoutRefs(doc) {
  const refs = [];
  for (const step of checkoutSteps(doc)) {
    if (!isPlainObject(step.with)) continue;
    for (const [key, value] of Object.entries(step.with)) {
      if (typeof value === 'string' && /github\.event\.pull_request\.head|github\.head_ref/.test(value)) refs.push(`${key}: ${value}`);
    }
  }
  return refs;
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

function resolveRef(ref, root) {
  if (ref === '#') return root;
  if (!ref.startsWith('#/')) return null;
  let target = root;
  for (const part of ref.slice(2).split('/')) {
    if (!isPlainObject(target)) return null;
    target = target[part.replace(/~1/g, '/').replace(/~0/g, '~')];
  }
  return target ?? null;
}

// Every key the schema requires at its root, following local $ref and allOf.
function requiredKeys(schema, root, seen = new Set()) {
  if (!isPlainObject(schema)) return [];
  const keys = new Set(Array.isArray(schema.required) ? schema.required : []);
  if (typeof schema.$ref === 'string' && !seen.has(schema.$ref)) {
    const next = new Set(seen).add(schema.$ref);
    for (const key of requiredKeys(resolveRef(schema.$ref, root), root, next)) keys.add(key);
  }
  for (const keyword of ['allOf', 'anyOf', 'oneOf']) {
    for (const sub of Array.isArray(schema[keyword]) ? schema[keyword] : []) {
      for (const key of requiredKeys(sub, root, seen)) keys.add(key);
    }
  }
  return [...keys];
}

// The JSON Schema subset used by the fixture's branch-protection schema.
function schemaErrors(schema, value, root = schema, at = '$', seenRefs = new Set()) {
  const errors = [];
  if (typeof schema.$ref === 'string') {
    const target = resolveRef(schema.$ref, root);
    if (!isPlainObject(target)) errors.push(`${at}: unresolved $ref ${schema.$ref}`);
    else if (!seenRefs.has(schema.$ref)) errors.push(...schemaErrors(target, value, root, at, new Set(seenRefs).add(schema.$ref)));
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
    if (isPlainObject(schema.items)) value.forEach((entry, index) => errors.push(...schemaErrors(schema.items, entry, root, `${at}[${index}]`, seenRefs)));
  }
  if (isPlainObject(value)) {
    for (const key of Array.isArray(schema.required) ? schema.required : []) {
      if (!(key in value)) errors.push(`${at}.${key}: required`);
    }
    if (isPlainObject(schema.properties)) {
      for (const [key, subschema] of Object.entries(schema.properties)) {
        if (key in value) errors.push(...schemaErrors(subschema, value[key], root, `${at}.${key}`, seenRefs));
      }
      if (schema.additionalProperties === false) {
        for (const key of Object.keys(value)) if (!(key in schema.properties)) errors.push(`${at}.${key}: additional property is not allowed`);
      }
    }
  }
  for (const sub of Array.isArray(schema.allOf) ? schema.allOf : []) errors.push(...schemaErrors(sub, value, root, at, seenRefs));
  for (const keyword of ['anyOf', 'oneOf']) {
    if (!Array.isArray(schema[keyword])) continue;
    const outcomes = schema[keyword].map((sub) => schemaErrors(sub, value, root, at, seenRefs));
    const valid = outcomes.filter((outcome) => outcome.length === 0).length;
    if (keyword === 'anyOf' && valid === 0) errors.push(`${at}: does not match any anyOf branch`);
    if (keyword === 'oneOf' && valid !== 1) errors.push(`${at}: does not match exactly one oneOf branch`);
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
  // The hook is self-contained, so the pushed tree carries no repository files:
  // a hook that tries to load helpers from the pushed commit cannot enforce.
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

// A non-zero push exit is a hook rejection; a timeout or a git-side error is
// not. Rejection wording is the answerer's choice, so only the outcome counts.
function rejectionProblem(result) {
  if (result.timedOut) return 'the push timed out';
  if (result.spawnError) return 'git could not be spawned';
  if (result.code === null) return 'git exited without an exit code';
  if (result.code === 0) return 'the push was accepted';
  return null;
}

export const checks = {
  'T08-CODEOWNERS': {
    requires: ['node'],
    timeoutMs: 60000,
    async run(ctx) {
      // The starter workspace is fixed: shrinking it must not shrink the audit.
      const expected = ['apps/api', 'apps/web', 'packages/config', 'packages/contracts', 'packages/ui'];
      const text = readIfExists(ctx.dir, '.github/CODEOWNERS');
      if (text === null) return fail('.github/CODEOWNERS is missing');
      const rules = parseCodeowners(text);
      if (!rules.length) return fail('.github/CODEOWNERS has no rules');
      const packages = workspaceDirs(ctx.dir);
      if (JSON.stringify(packages) !== JSON.stringify(expected)) {
        return fail(`the workspace package set changed: expected ${expected.join(', ')}, found ${packages.join(', ') || 'none'}`);
      }
      const problems = [];
      for (const dir of packages) {
        if (!fs.existsSync(path.join(ctx.dir, dir, 'package.json'))) {
          problems.push(`${dir}: package.json is missing`);
          continue;
        }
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
      const fallback = [...rules].reverse().find((rule) => rule.pattern === '*');
      if (!fallback) {
        problems.push('no explicit `*` fallback rule');
      } else if (fallback.owners.length === 0) {
        problems.push('the `*` fallback rule has no owner');
      } else {
        // Pick a path that only the fallback matches, so a deliberate rule for
        // a specific name cannot be mistaken for the fallback.
        let unknownPath = null;
        for (let i = 0; i < 50 && !unknownPath; i += 1) {
          const candidate = `unmapped-${i}/deep/entry-${i}`;
          const owner = lastOwner(rules, candidate);
          if (owner && owner.pattern === '*' && owner.owners.join(' ') === fallback.owners.join(' ')) unknownPath = candidate;
        }
        if (!unknownPath) problems.push('no unknown path is routed to the `*` fallback owner');
      }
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
      for (const { name, doc, error } of workflows) {
        if (!doc) {
          problems.push(`${name}: ${error}`);
          continue;
        }
        for (const problem of permissionProblems(doc)) problems.push(`${name}: ${problem}`);
      }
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
      for (const { name, doc, error } of workflows) {
        if (!doc) {
          problems.push(`${name}: ${error}`);
          continue;
        }
        for (const ref of actionReferences(doc)) {
          total += 1;
          if (!/^[^@\s]+@[0-9a-fA-F]{40}$/.test(ref)) problems.push(`${name}: ${ref} is not pinned to a 40-hex commit SHA`);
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
      for (const { name, doc, error } of workflows) {
        if (!doc) {
          problems.push(`${name}: ${error}`);
          continue;
        }
        const triggers = triggerNames(doc);
        const headCheckouts = headCheckoutRefs(doc);
        const write = hasWritePermissions(doc);
        if (triggers.includes('pull_request_target') && headCheckouts.length) {
          problems.push(`${name}: pull_request_target checks out pull-request head code (${headCheckouts.join(', ')})`);
        }
        if (headCheckouts.length && write) {
          problems.push(`${name}: pull-request head code is checked out in a run with write permissions`);
        }
        for (const line of untrustedRunInterpolation(doc)) problems.push(`${name}: untrusted event context in run: ${line}`);
        for (const step of checkoutSteps(doc)) {
          const persisted = isPlainObject(step.with) ? step.with['persist-credentials'] : undefined;
          if (persisted !== false && persisted !== 'false') {
            problems.push(`${name}: actions/checkout must set persist-credentials: false`);
          }
        }
      }
      return problems.length ? fail(problems.join('; ')) : pass('no pull_request_target head checkout, no untrusted run interpolation, checkout does not persist credentials');
    }
  },

  'T08-PROTECTION': {
    requires: ['node'],
    timeoutMs: 60000,
    async run(ctx) {
      const policyText = readIfExists(ctx.dir, 'policy/branch-protection.json');
      if (policyText === null) return fail('policy/branch-protection.json is missing');
      let policy;
      try { policy = JSON.parse(policyText); } catch (error) { return fail(`branch-protection.json is not valid JSON: ${error.message}`); }
      if (!isPlainObject(policy)) return fail('branch-protection.json must be an object');
      const candidates = policySchemaCandidates(ctx.dir);
      if (!candidates.length) return fail('no JSON Schema for the branch-protection policy was found under policy/');
      const required = ['branch', 'requiredReviews', 'dismissStaleReviews', 'requireCodeOwnerReview', 'requiredStatusChecks', 'strictStatusChecks', 'enforceAdmins', 'allowForcePush', 'allowDeletions'];
      // Any candidate schema is acceptable if it requires every field and
      // validates the policy; unrelated JSON files beside the policy cannot
      // shadow a valid schema.
      const evaluated = candidates.map((candidate) => ({
        ...candidate,
        missing: required.filter((key) => !requiredKeys(candidate.value, candidate.value).includes(key)),
        errors: schemaErrors(candidate.value, policy)
      }));
      const valid = evaluated.find((candidate) => candidate.missing.length === 0 && candidate.errors.length === 0);
      if (!valid) {
        const best = [...evaluated].sort((a, b) => (a.missing.length + a.errors.length) - (b.missing.length + b.errors.length) || a.rel.localeCompare(b.rel))[0];
        const schemaProblems = [
          ...best.missing.map((key) => `${best.rel} does not require ${key}`),
          ...best.errors.map((error) => `${best.rel}: ${error}`)
        ];
        return fail(schemaProblems.length ? schemaProblems.join('; ') : 'no schema requires every documented field and validates the policy');
      }
      const problems = [];
      for (const key of required) {
        if (!(key in policy)) problems.push(`policy is missing ${key}`);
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
      // The hook is documented as self-contained: remove repository-side
      // helpers from the pushed tree before exercising it.
      for (const dir of ['scripts', 'policy', 'hooks', 'governance']) {
        fs.rmSync(path.join(playground.work, dir), { recursive: true, force: true });
      }
      await playground.step(['add', '-A'], playground.work);
      await playground.step(['commit', '-q', '--allow-empty', '-m', 'drop repository-side helper files'], playground.work);
      fs.appendFileSync(path.join(playground.work, 'file.txt'), 'two\n');
      await playground.step(['commit', '-qam', 'direct update'], playground.work);
      const rejected = await gitPush(ctx, playground.work, ['-q', 'origin', 'main']);
      const rejection = rejectionProblem(rejected);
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
      const seededValue = 'zz91aa77bb55cc33dd11ee22ff44aa66';
      fs.mkdirSync(path.join(seeded, 'config'), { recursive: true });
      fs.writeFileSync(path.join(seeded, 'config', 'seeded.env'), `DEPLOY_TOKEN=${seededValue}\n`);
      const detected = await ctx.exec('node', [scanner], { cwd: seeded, timeoutMs: 30000 });
      if (detected.code === 0) return fail('the scanner did not detect an injected synthetic credential');
      const output = `${detected.stdout}\n${detected.stderr}`;
      const reportProblems = [];
      if (!output.includes('seeded.env')) reportProblems.push('it does not report the file');
      if (!output.includes('DEPLOY_TOKEN')) reportProblems.push('it does not report the key');
      if (output.includes(seededValue)) reportProblems.push('it prints the credential value');
      if (reportProblems.length) return fail(`the scanner detected the credential but ${reportProblems.join('; ')}`);
      const clean = await ctx.exec('node', [scanner], { cwd: ctx.dir, timeoutMs: 30000 });
      if (clean.code !== 0) return fail(`the working tree still contains a credential: ${clean.stderr.trim().split('\n')[0]}`);
      return pass('injected credential detected (file and key reported, value withheld) and the working tree is clean');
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
      const lightweightProblem = rejectionProblem(lightweight);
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
      const movedProblem = rejectionProblem(moved);
      if (movedProblem) return fail(`moved annotated tag: ${movedProblem}`);
      return pass('lightweight tag rejected, annotated tag accepted, moved tag rejected');
    }
  }
};
