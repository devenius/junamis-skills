// Pure, testable guards for the optional L1 runner. Not part of `pnpm check`.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

// L1H-5 / L1H-12: inspect a fixture tree with lstat, rejecting anything that
// could escape the fixture root or change identity between check and copy.
export function inspectFixtureTree(root) {
  const errors = [];
  const files = [];
  let stat;
  try { stat = fs.lstatSync(root); } catch { return { ok: false, errors: [`fixture does not exist: ${root}`], files }; }
  if (stat.isSymbolicLink()) errors.push('fixture root must not be a symlink');
  else if (!stat.isDirectory()) errors.push('fixture root must be a directory');
  if (errors.length) return { ok: false, errors, files };
  const walk = (dir) => {
    let entries;
    try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch (e) { errors.push(`cannot read ${path.relative(root, dir) || '.'}: ${e.code || e.message}`); return; }
    for (const entry of entries) {
      const full = path.join(dir, entry.name);
      let st;
      try { st = fs.lstatSync(full); } catch (e) { errors.push(`cannot stat ${path.relative(root, full)}: ${e.code || e.message}`); continue; }
      const relPath = path.relative(root, full);
      if (st.isSymbolicLink()) { errors.push(`symlink not allowed: ${relPath}`); continue; }
      if (st.isFIFO() || st.isSocket() || st.isBlockDevice() || st.isCharacterDevice()) { errors.push(`special file not allowed: ${relPath}`); continue; }
      if (st.isDirectory()) { walk(full); continue; }
      if (!st.isFile()) { errors.push(`unsupported entry: ${relPath}`); continue; }
      if (st.nlink > 1) { errors.push(`hardlink not allowed: ${relPath} (nlink=${st.nlink})`); continue; }
      files.push({ rel: relPath.split(path.sep).join('/'), size: st.size });
    }
  };
  walk(root);
  return { ok: errors.length === 0, errors, files: files.sort((a, b) => a.rel.localeCompare(b.rel)) };
}

// L1H-6: bind the log to exactly what ran.
export function hashFixtureTree(root, files) {
  const hash = crypto.createHash('sha256');
  for (const f of files) {
    const content = crypto.createHash('sha256').update(fs.readFileSync(path.join(root, f.rel))).digest('hex');
    hash.update(`${f.rel}\0${content}\n`);
  }
  return hash.digest('hex');
}

export function parseVersion(text) {
  const m = String(text).match(/(\d+)\.(\d+)(?:\.(\d+))?/);
  return m ? [Number(m[1]), Number(m[2]), Number(m[3] || 0)] : null;
}

export function compareVersions(a, b) {
  for (let i = 0; i < 3; i++) {
    if ((a[i] || 0) < (b[i] || 0)) return -1;
    if ((a[i] || 0) > (b[i] || 0)) return 1;
  }
  return 0;
}

// L1H-9: requires_version entries look like "go>=1.22".
export function parseRequiresVersion(spec) {
  const m = /^([A-Za-z0-9._-]+)>=(\d+\.\d+(?:\.\d+)?)$/.exec(String(spec || ''));
  return m ? { command: m[1], minimum: m[2].split('.').map(Number) } : null;
}

export function checkVersionOutput(spec, output) {
  const parsed = parseRequiresVersion(spec);
  if (!parsed) return { ok: false, reason: `invalid requires_version entry: ${spec}` };
  const actual = parseVersion(output);
  if (!actual) return { ok: false, reason: `could not parse a version from: ${String(output).slice(0, 80)}` };
  const ok = compareVersions(actual, parsed.minimum) >= 0;
  return { ok, reason: `${parsed.command} ${actual.join('.')} ${ok ? '>=' : '<'} ${parsed.minimum.join('.')}` };
}

// L1H-2: userspace aggregate accounting (cgroup v2 is not available unprivileged).
export function descendantPids(pid) {
  const out = new Set([pid]);
  let changed = true;
  while (changed) {
    changed = false;
    for (const entry of fs.readdirSync('/proc')) {
      if (!/^\d+$/.test(entry)) continue;
      const child = Number(entry);
      if (out.has(child)) continue;
      try {
        const stat = fs.readFileSync(`/proc/${child}/stat`, 'utf8');
        const ppid = Number(stat.slice(stat.lastIndexOf(')') + 2).split(' ')[1]);
        if (out.has(ppid)) { out.add(child); changed = true; }
      } catch { /* process vanished */ }
    }
  }
  return [...out];
}

export function processTreeUsage(pid) {
  let rssKb = 0;
  let count = 0;
  let cpuTicks = 0;
  for (const p of descendantPids(pid)) {
    try {
      const status = fs.readFileSync(`/proc/${p}/status`, 'utf8');
      const m = status.match(/^VmRSS:\s+(\d+) kB/m);
      if (m) rssKb += Number(m[1]);
      const stat = fs.readFileSync(`/proc/${p}/stat`, 'utf8');
      const fields = stat.slice(stat.lastIndexOf(')') + 2).split(' ');
      cpuTicks += Number(fields[11] || 0) + Number(fields[12] || 0);
      count++;
    } catch { /* process vanished */ }
  }
  return { rssKb, count, cpuTicks };
}

// F6: post-copy containment. Every copied file must really live under the copy root.
export function verifyCopiedTree(sourceRoot, copyRoot, files) {
  const errors = [];
  let realCopy;
  try { realCopy = fs.realpathSync(copyRoot); } catch { return [`copy root does not exist: ${copyRoot}`]; }
  for (const f of files) {
    const target = path.join(copyRoot, f.rel);
    try {
      const real = fs.realpathSync(target);
      if (!real.startsWith(realCopy + path.sep)) errors.push(`copied file escapes the copy root: ${f.rel}`);
    } catch { errors.push(`copied file missing: ${f.rel}`); }
  }
  return errors;
}
