#!/usr/bin/env node
// Deterministic rubric index. `--check` fails when a rubric changed without
// regenerating the index.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import YAML from 'yaml';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const RUBRICS = path.resolve(HERE, '..', '..', 'fixtures', 'evaluations', 'l2', 'rubrics');
const INDEX = path.join(RUBRICS, 'index.yaml');

function build() {
  const files = ['generic.yaml', ...fs.readdirSync(RUBRICS).filter((name) => /^EQ-T\d\d\.yaml$/.test(name)).sort()];
  return {
    schema: 'junamis.l2_rubric_index.v1',
    rubrics: files.map((name) => {
      const bytes = fs.readFileSync(path.join(RUBRICS, name));
      const doc = YAML.parse(bytes.toString('utf8'));
      return {
        task: doc.task ?? 'generic',
        file: name,
        rubric_version: doc.rubric_version ?? doc.version ?? 1,
        sha256: crypto.createHash('sha256').update(bytes).digest('hex')
      };
    })
  };
}

const expected = `${YAML.stringify(build(), { lineWidth: 0 })}`;
if (process.argv.includes('--check')) {
  const actual = fs.existsSync(INDEX) ? fs.readFileSync(INDEX, 'utf8') : '';
  if (actual !== expected) {
    console.error('rubric-index: stale; run node scripts/evaluation/harness/generate-rubric-index.mjs');
    process.exit(1);
  }
  console.log('rubric-index: ok');
} else {
  fs.writeFileSync(INDEX, expected);
  console.log(`rubric-index: wrote ${INDEX}`);
}
