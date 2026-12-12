#!/usr/bin/env node
// Validate the SBOM against package.json and the vendored runtime packages.
import fs from 'node:fs';
import path from 'node:path';

const errors = [];
const expect = (ok, message) => { if (!ok) errors.push(message); };

const sbom = JSON.parse(fs.readFileSync('sbom.cdx.json', 'utf8'));
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));

expect(sbom.bomFormat === 'CycloneDX', 'bomFormat must be CycloneDX');
expect(typeof sbom.specVersion === 'string', 'specVersion is required');
expect(sbom.metadata?.component?.name === pkg.name, 'metadata.component.name must match package.json');
expect(sbom.metadata?.component?.version === pkg.version, 'metadata.component.version must match package.json');

const components = Array.isArray(sbom.components) ? sbom.components : [];
expect(components.length > 0, 'at least one runtime component is required');
for (const component of components) {
  expect(typeof component.name === 'string' && component.name.length > 0, 'component name');
  expect(/^\d+\.\d+/.test(component.version ?? ''), `component ${component.name} needs a resolved version`);
  expect(/^pkg:/.test(component.purl ?? ''), `component ${component.name} needs a purl`);
}

const vendorDir = path.join(process.cwd(), 'vendor');
if (fs.existsSync(vendorDir)) {
  for (const entry of fs.readdirSync(vendorDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const manifest = path.join(vendorDir, entry.name, 'package.json');
    if (!fs.existsSync(manifest)) continue;
    const dependency = JSON.parse(fs.readFileSync(manifest, 'utf8'));
    expect(
      components.some((component) => component.name === dependency.name && component.version === dependency.version),
      `${dependency.name}@${dependency.version} is not listed`,
    );
  }
}

if (errors.length > 0) {
  console.error(`sbom: ${errors.length} error(s)`);
  for (const error of errors) console.error(`FAIL: ${error}`);
  process.exit(1);
}
console.log(`sbom: ok (${components.length} component(s))`);
