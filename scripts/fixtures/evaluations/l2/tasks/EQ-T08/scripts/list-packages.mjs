#!/usr/bin/env node
// Print the workspace package graph from the real package.json files.
import fs from 'node:fs';
import path from 'node:path';

const groups = ['apps', 'packages'];
const packages = [];
for (const group of groups) {
  for (const entry of fs.readdirSync(group, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const dir = path.join(group, entry.name);
    const manifest = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'));
    packages.push({ dir, name: manifest.name, version: manifest.version });
  }
}
console.log(JSON.stringify(packages, null, 2));
