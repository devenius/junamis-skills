import { loadCatalog, abs, exists, read, frontmatter, body, lineCount, loadSchemas, schemaErrors, reportErrors } from './lib/common.mjs';

const errors = [];
const schemas = loadSchemas();
const catalog = loadCatalog();
const planned = catalog.skills.filter(e => e.status === 'planned');
const sections = [
  ['status', /## .*status/i],
  ['scope', /## .*scope/i],
  ['activation', /## .*activation|## .*when to use/i],
  ['topics', /## .*topics?/i],
  ['workflow', /## .*workflow|## .*approach|## .*implementation/i],
  ['failure', /## .*failure|## .*safety|## .*risk/i],
  ['evaluation', /## .*evaluation/i],
  ['related', /## .*related/i],
  ['external', /## .*external/i],
  ['references', /## .*reference/i],
  ['sources', /## .*source/i],
  ['legacy', /## .*legacy/i],
  ['questions', /## .*questions?/i]
];
for (const e of planned) {
  const file = abs('plans', 'skills', e.id, 'PLAN.md');
  if (!exists(file)) { errors.push(`${e.id}: missing PLAN.md`); continue; }
  const text = read(file);
  const fm = frontmatter(text);
  if (!fm) { errors.push(`${e.id}: invalid frontmatter`); continue; }
  for (const err of schemaErrors(schemas['plan-frontmatter'], fm)) errors.push(`${e.id}: ${err}`);
  if (fm.id !== e.id) errors.push(`${e.id}: frontmatter id mismatch`);
  if (fm.status !== 'planned') errors.push(`${e.id}: status must be planned`);
  if (fm.family !== e.family) errors.push(`${e.id}: family mismatch`);
  if (fm.kind !== e.kind) errors.push(`${e.id}: kind mismatch`);
  if (fm.category !== e.category) errors.push(`${e.id}: category mismatch`);
  const deep = text.includes('IMPLEMENTATION-READY PLAN —');
  const scoped = text.includes('SCOPED OUTLINE —');
  if (deep === scoped) errors.push(`${e.id}: Status must contain exactly one plan-depth marker`);
  if (lineCount(text) < 35) errors.push(`${e.id}: plan is too short (${lineCount(text)} lines)`);
  for (const [label, re] of sections) if (!re.test(body(text))) errors.push(`${e.id}: missing ${label} section`);
  if (exists(abs('plans', 'skills', e.id, 'SKILL.md'))) errors.push(`${e.id}: plan directory contains SKILL.md`);
  if (/(this|the) (skill|plan|implementation) (is|was) (validated|verified|complete)/i.test(text)) errors.push(`${e.id}: plan claims validation/completion`);
  const topicBlock = body(text).split(/## .*topics?/i)[1]?.split(/\n## /)[0] || '';
  if ((topicBlock.match(/^[-*] /gm) || []).length < 3) errors.push(`${e.id}: topics section needs at least 3 bullets`);
  const evalBlock = body(text).split(/## .*evaluation/i)[1]?.split(/\n## /)[0] || '';
  if ((evalBlock.match(/^[-*] /gm) || []).length < 4) errors.push(`${e.id}: evaluation section needs at least 4 cases`);
}
reportErrors('plans', errors);
if (errors.length) process.exit(1);
