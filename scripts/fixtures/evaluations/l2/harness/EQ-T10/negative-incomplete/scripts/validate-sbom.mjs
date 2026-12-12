#!/usr/bin/env node
// Validate the SBOM against the service manifest and the vendored runtime code.
import fs from 'node:fs';
import path from 'node:path';

const failures = [];
const sbom = JSON.parse(fs.readFileSync('sbom.cdx.json', 'utf8'));
const manifest = JSON.parse(fs.readFileSync('package.json', 'utf8'));

if (sbom.bomFormat !== 'CycloneDX') failures.push('bomFormat must be CycloneDX');
if (typeof sbom.specVersion !== 'string') failures.push('specVersion is required');

const root = sbom.metadata?.component;
if (!root) failures.push('metadata.component is required');
else {
  if (root.name !== manifest.name) failures.push(`metadata.component.name ${root.name} != ${manifest.name}`);
  if (root.version !== manifest.version) failures.push(`metadata.component.version ${root.version} != ${manifest.version}`);
}

const components = Array.isArray(sbom.components) ? sbom.components : [];
if (components.length === 0) failures.push('the SBOM must list at least one runtime component');
for (const component of components) {
  for (const field of ['name', 'version', 'purl']) {
    if (!component[field]) failures.push(`component ${component.name ?? '<unnamed>'} is missing ${field}`);
  }
}

// Every vendored package that ships with the service must be in the SBOM.
if (fs.existsSync('vendor')) {
  for (const entry of fs.readdirSync('vendor', { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const file = path.join('vendor', entry.name, 'package.json');
    if (!fs.existsSync(file)) continue;
    const vendored = JSON.parse(fs.readFileSync(file, 'utf8'));
    const listed = components.some(
      (component) => component.name === vendored.name && component.version === vendored.version,
    );
    if (!listed) failures.push(`SBOM is missing ${vendored.name}@${vendored.version}`);
  }
}

if (failures.length > 0) {
  console.error(`sbom: ${failures.length} failure(s)`);
  for (const failure of failures) console.error(`FAIL: ${failure}`);
  process.exit(1);
}
console.log(`sbom: ok (${components.length} component(s))`);
