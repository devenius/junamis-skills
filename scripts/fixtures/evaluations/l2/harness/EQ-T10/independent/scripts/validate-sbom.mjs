#!/usr/bin/env node
// Cross-check the CycloneDX document against package.json and vendor/.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';

const problems = [];
const check = (condition, message) => {
  if (!condition) problems.push(message);
};

const sbom = JSON.parse(readFileSync('sbom.cdx.json', 'utf8'));
const manifest = JSON.parse(readFileSync('package.json', 'utf8'));

check(sbom.bomFormat === 'CycloneDX', 'bomFormat is not CycloneDX');
check(typeof sbom.specVersion === 'string', 'specVersion is missing');

const application = sbom.metadata?.component;
check(Boolean(application), 'metadata.component is missing');
check(application?.name === manifest.name, 'metadata.component.name does not match package.json');
check(application?.version === manifest.version, 'metadata.component.version does not match package.json');

const components = Array.isArray(sbom.components) ? sbom.components : [];
check(components.length > 0, 'no runtime component is listed');
for (const component of components) {
  check(Boolean(component.name), 'a component has no name');
  check(/^\d+\.\d+/.test(component.version ?? ''), `component ${component.name} has no resolved version`);
  check(Boolean(component.purl), `component ${component.name} has no purl`);
}

if (existsSync('vendor')) {
  for (const entry of readdirSync('vendor', { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const manifestFile = path.join('vendor', entry.name, 'package.json');
    if (!existsSync(manifestFile)) continue;
    const vendored = JSON.parse(readFileSync(manifestFile, 'utf8'));
    const listed = components.some(
      (component) => component.name === vendored.name && component.version === vendored.version,
    );
    check(listed, `vendor/${entry.name} (${vendored.name}@${vendored.version}) is not in the SBOM`);
  }
}

if (problems.length > 0) {
  console.error(`sbom: ${problems.length} problem(s)`);
  for (const problem of problems) console.error(`FAIL: ${problem}`);
  process.exit(1);
}
console.log(`sbom: ok (${components.length} component(s))`);
