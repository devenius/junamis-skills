import fs from 'node:fs';
import { loadCatalog, abs } from './lib/common.mjs';
import fsx from 'node:fs';
const check = process.argv.includes('--check');
const catalog = loadCatalog();
const plannedEntries = catalog.skills.filter(e=>e.status==='planned');
const deep = plannedEntries.filter(e=>{const f=abs('plans','skills',e.id,'PLAN.md'); return fsx.existsSync(f) && !fsx.readFileSync(f,'utf8').includes('Technology anchors to verify');}).length;
const scoped = plannedEntries.length - deep;
const cats = ['foundation','languages','web-frontend','full-stack','backend','mobile-desktop','data-persistence','security-identity','product-integrations','testing-quality','infrastructure-devops','developer-tooling'];
const rows = cats.map(c=>{
  const all = catalog.skills.filter(e=>e.category===c);
  const ready = all.filter(e=>e.status==='ready').length;
  return `| ${c} | ${ready} | ${all.length-ready} | ${all.length} |`;
});
const ready = catalog.skills.filter(e=>e.status==='ready').map(e=>`- \`${e.id}\` — \`${e.path}\``);
const text = `# Skill coverage\n\nGenerated from \`catalog/skills.yaml\`. Do not edit by hand; run \`pnpm generate\`.\n\n## Totals\n\n| Metric | Count |\n|---|---:|\n| Catalog IDs | ${catalog.skills.length} |\n| Families | ${catalog.skills.filter(e=>e.kind!=='capability').length} |\n| Capabilities | ${catalog.skills.filter(e=>e.kind==='capability').length} |\n| Ready | ${catalog.skills.filter(e=>e.status==='ready').length} |\n| Planned | ${plannedEntries.length} |
| Priority plans (deeply authored) | ${deep} |
| Scoped outlines (anchored, to expand) | ${scoped} |\n\n## By category\n\n| Category | Ready | Planned | Total |\n|---|---:|---:|---:|\n${rows.join('\n')}\n\n## Ready skills\n\n${ready.join('\n')}\n`;
const file = abs('docs','skill-coverage.md');
if (check) {
  if (fs.readFileSync(file,'utf8') !== text) { console.error('docs/skill-coverage.md is stale'); process.exit(1); }
  console.log('coverage: ok');
} else {
  fs.mkdirSync(abs('docs'),{recursive:true});
  fs.writeFileSync(file,text);
  console.log('coverage regenerated');
}
