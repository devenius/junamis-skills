import fs from 'node:fs';
import { loadCatalog, writeYaml, abs } from './lib/common.mjs';
const check = process.argv.includes('--check');
const catalog = loadCatalog();
const ready = catalog.skills.filter(e=>e.status==='ready').map(e=>({id:e.id,path:e.path,description:e.scope}));
const data = {schema_version:1, generated_from:'catalog/skills.yaml', skills:ready};
const file = abs('catalog','ready-skills.yaml');
if (check) {
  const current = fs.readFileSync(file,'utf8');
  const expected = (await import('yaml')).default.stringify(data,{lineWidth:0});
  if (current !== expected) { console.error('catalog/ready-skills.yaml is stale'); process.exit(1); }
  console.log('ready manifest: ok');
} else {
  writeYaml(file,data);
  console.log('ready manifest regenerated');
}
