import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import YAML from 'yaml';
import Ajv2020 from 'ajv/dist/2020.js';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function abs(...parts) { return path.join(ROOT, ...parts); }
export function exists(p) { return fs.existsSync(p); }
export function read(p) { return fs.readFileSync(p, 'utf8'); }
export function readJson(p) { return JSON.parse(read(p)); }
export function readYaml(p) { return YAML.parse(read(p)); }
export function writeYaml(p, value) { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, YAML.stringify(value, { lineWidth: 0 })); }
export function writeText(p, value) { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, value); }
export function listDirs(p) { return fs.existsSync(p) ? fs.readdirSync(p, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name).sort() : []; }
export function listFiles(p, ext = null) {
  const out = [];
  if (!fs.existsSync(p)) return out;
  for (const e of fs.readdirSync(p, { withFileTypes: true })) {
    const full = path.join(p, e.name);
    if (e.isDirectory()) out.push(...listFiles(full, ext));
    else if (!ext || e.name.endsWith(ext)) out.push(full);
  }
  return out.sort();
}
export function rel(p) { return path.relative(ROOT, p).split(path.sep).join('/'); }
export function frontmatter(text) {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/);
  if (!m) return null;
  try { return YAML.parse(m[1]); } catch { return null; }
}
export function body(text) {
  const m = text.match(/^---\r?\n[\s\S]*?\r?\n---\r?\n/);
  return m ? text.slice(m[0].length) : text;
}
export function lineCount(text) { return text.split(/\r?\n/).length; }
export function loadSchemas() {
  const names = ['skills','categories','external-skills','aliases','plan-frontmatter','evaluation','quality'];
  const ajv = new Ajv2020({ allErrors: true, strict: true });
  const out = {};
  for (const n of names) out[n] = ajv.compile(readJson(abs('schemas', `${n}.schema.json`)));
  return out;
}
export function schemaErrors(validateFn, data) {
  return validateFn(data) ? [] : (validateFn.errors || []).map(e => `${e.instancePath || '/'} ${e.message}`);
}
export function loadCatalog() { return readYaml(abs('catalog', 'skills.yaml')); }
export function loadCategories() { return readYaml(abs('catalog', 'categories.yaml')); }
export function loadExternal() { return readYaml(abs('catalog', 'external-skills.yaml')); }
export function loadAliases() { return readYaml(abs('catalog', 'aliases.yaml')); }
export function idsOf(catalog) { return new Set(catalog.skills.map(s => s.id)); }
export function isReady(e) { return e.status === 'ready'; }
export function expectedPath(e) { return `${isReady(e) ? 'skills' : 'plans/skills'}/${e.id}`; }
export function hasSkillFile(id) { return exists(abs('skills', id, 'SKILL.md')); }
export function hasPlanFile(id) { return exists(abs('plans', 'skills', id, 'PLAN.md')); }
export function compactId(id) { return id.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
export function fail(message) { throw new Error(message); }
export function reportErrors(name, errors) {
  if (errors.length) {
    console.error(`\n${name}: ${errors.length} error(s)`);
    for (const e of errors) console.error(`- ${e}`);
    process.exitCode = 1;
    return false;
  }
  console.log(`${name}: ok`);
  return true;
}
