import fs from 'node:fs';
import { loadCatalog, writeYaml, abs } from './lib/common.mjs';
const check = process.argv.includes('--check');
const catalog = loadCatalog();
const catOrder = ['foundation','languages','web-frontend','full-stack','backend','mobile-desktop','data-persistence','security-identity','product-integrations','testing-quality','infrastructure-devops','developer-tooling'];
const rank = Object.fromEntries(catOrder.map((c,i)=>[c,i]));
catalog.skills.sort((a,b)=> rank[a.category]-rank[b.category] || a.family.localeCompare(b.family) || (a.kind==='capability')-(b.kind==='capability') || a.id.localeCompare(b.id));
const file = abs('catalog','skills.yaml');
if (check) {
  const current = fs.readFileSync(file,'utf8');
  const expected = (await import('yaml')).default.stringify(catalog,{lineWidth:0});
  if (current !== expected) { console.error('catalog/skills.yaml is not in canonical order'); process.exit(1); }
  console.log('catalog order: ok');
} else {
  writeYaml(file, catalog);
  console.log('catalog regenerated');
}
