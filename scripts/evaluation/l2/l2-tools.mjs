#!/usr/bin/env node
// Deterministic L2 preparation, blinding, ledger and analysis tools.
// It never calls a model and holds no provider configuration.
import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';
import { loadDefinition } from './lib/definition.mjs';
import { randomizeRuns } from './lib/randomize.mjs';
import { createBlindPackets, summarizeLeaks, writeBlindSet } from './lib/blind.mjs';
import { validateRunRecord } from './lib/record.mjs';
import { createLedger, ledgerStatus, reconcile, reserve } from './lib/ledger.mjs';
import { analyzeExperiment, markdown } from './lib/analyze.mjs';

const args = process.argv.slice(2);
const command = args[0];
const rest = args.slice(1);
const flag = (name, fallback) => { const i = rest.indexOf(name); return i >= 0 ? rest[i + 1] : fallback; };
const has = (name) => rest.includes(name);
const positional = rest.filter((arg, i) => !arg.startsWith('--') && !(i > 0 && rest[i - 1]?.startsWith('--') && !['--json', '--missing', '--show-key'].includes(rest[i - 1])));
const readYaml = (file) => YAML.parse(fs.readFileSync(file, 'utf8'));
const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const write = (file, text) => {
  const target = path.resolve(file);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  const temp = `${target}.${process.pid}.tmp`;
  fs.writeFileSync(temp, text);
  fs.renameSync(temp, target);
};

function usage() {
  console.error(`usage: l2-tools.mjs <command> [options]

  freeze <definition.yaml>
  randomize <definition.yaml> [--out runs.yaml]
  blind <answers.yaml> --seed <n> [--terms terms.txt] [--out DIR] [--show-key]
  validate-record <record.json|yaml>
  analyze <records.json> [--definition def.yaml] [--baseline NAME] [--treatment NAME] [--min-tasks N] [--scale-max N] [--resamples N] [--seed N] [--json] [--out report.md]
  ledger init --file ledger.json --cap <usd> [--price-table-version V]
  ledger reserve --file ledger.json --label L --input-upper N --max-output N --price-in P --price-out P
  ledger reconcile --file ledger.json --entry ID [--actual-in N --actual-out N --price-in P --price-out P | --missing --reason TEXT]
  ledger status --file ledger.json`);
}

function fail(message) { console.error(`l2-tools: ${message}`); process.exit(1); }

try {
  if (command === 'freeze') {
    const file = positional[0] ?? fail('freeze needs a definition file');
    const { doc, sha256 } = loadDefinition(file);
    console.log(`${doc.id}\nsha256:${sha256}`);
  } else if (command === 'randomize') {
    const file = positional[0] ?? fail('randomize needs a definition file');
    const { doc, sha256 } = loadDefinition(file);
    const result = randomizeRuns(doc);
    const text = `# definition sha256:${sha256}\n${YAML.stringify(result, { lineWidth: 0 })}`;
    const out = flag('--out');
    if (out) { write(out, text); console.log(`wrote ${out}`); } else process.stdout.write(text);
  } else if (command === 'blind') {
    const file = positional[0] ?? fail('blind needs an answers file');
    const seed = Number(flag('--seed', '1'));
    if (!Number.isInteger(seed)) fail('--seed must be an integer');
    const doc = readYaml(file);
    const answers = Array.isArray(doc) ? doc : doc.answers;
    if (!Array.isArray(answers)) fail('answers file must be an array or {answers: [...]}');
    const termsFile = flag('--terms');
    const sensitiveTerms = termsFile ? fs.readFileSync(termsFile, 'utf8').split('\n').map((line) => line.trim()).filter((line) => line && !line.startsWith('#')) : [];
    const result = createBlindPackets(answers, { seed, sensitiveTerms });
    const leakSummary = summarizeLeaks(result.leaks, { packetCount: result.packets.length });
    const out = flag('--out');
    if (out) {
      const paths = writeBlindSet(out, result);
      console.log(`packets: ${paths.packets}\nkey: ${paths.key}\nleaks: ${JSON.stringify(leakSummary)}`);
    } else {
      process.stdout.write(YAML.stringify({ schema: result.schema, seed: result.seed, packets: result.packets }, { lineWidth: 0 }));
      console.error(`leaks: ${JSON.stringify(leakSummary)}`);
      if (has('--show-key')) process.stdout.write(YAML.stringify({ key: result.key }, { lineWidth: 0 }));
    }
  } else if (command === 'validate-record') {
    const file = positional[0] ?? fail('validate-record needs a record file');
    const record = /\.ya?ml$/.test(file) ? readYaml(file) : readJson(file);
    const errors = validateRunRecord(record);
    if (errors.length) { for (const error of errors) console.error(`- ${error}`); process.exit(1); }
    console.log('record: ok');
  } else if (command === 'analyze') {
    const file = positional[0] ?? fail('analyze needs a records file');
    const doc = readJson(file);
    const records = Array.isArray(doc) ? doc : doc.records;
    if (!Array.isArray(records)) fail('records file must be an array or {records: [...]}');
    const definitionFile = flag('--definition');
    const definition = definitionFile ? loadDefinition(definitionFile).doc : undefined;
    const result = analyzeExperiment(records, {
      baseline: flag('--baseline'),
      treatment: flag('--treatment'),
      resamples: Number(flag('--resamples', '10000')),
      seed: Number(flag('--seed', '1')),
      definition,
      minTasks: flag('--min-tasks') ? Number(flag('--min-tasks')) : undefined,
      scaleMax: flag('--scale-max') ? Number(flag('--scale-max')) : undefined
    });
    const text = has('--json') ? `${JSON.stringify(result, null, 2)}\n` : `${markdown(result)}\n`;
    const out = flag('--out');
    if (out) { write(out, text); console.log(`wrote ${out}`); } else process.stdout.write(text);
  } else if (command === 'ledger') {
    const sub = rest[0];
    const file = flag('--file');
    if (!file) fail('ledger needs --file');
    if (sub === 'init') {
      if (fs.existsSync(file) && !has('--force')) fail(`ledger already exists: ${file} (pass --force to replace it)`);
      const ledger = createLedger({ cap_usd: Number(flag('--cap')), price_table_version: flag('--price-table-version', 'unfrozen') });
      write(file, `${JSON.stringify(ledger, null, 2)}\n`);
      console.log(`ledger: ${file} cap=$${ledger.cap_usd}`);
    } else {
      const ledger = readJson(file);
      if (sub === 'reserve') {
        if (!has('--input-upper')) fail('ledger reserve requires --input-upper');
        const entry = reserve(ledger, {
          label: flag('--label'),
          inputTokensUpperBound: Number(flag('--input-upper')),
          maxOutputTokens: Number(flag('--max-output')),
          priceInPerMillion: Number(flag('--price-in')),
          priceOutPerMillion: Number(flag('--price-out'))
        });
        write(file, `${JSON.stringify(ledger, null, 2)}\n`);
        console.log(`reserved: ${entry.id} $${entry.reserved_usd}`);
      } else if (sub === 'reconcile') {
        const missing = has('--missing');
        const entry = reconcile(ledger, flag('--entry'), missing
          ? { missing: true, reason: flag('--reason') }
          : { actualInputTokens: Number(flag('--actual-in')), actualOutputTokens: Number(flag('--actual-out')), priceInPerMillion: Number(flag('--price-in')), priceOutPerMillion: Number(flag('--price-out')) });
        write(file, `${JSON.stringify(ledger, null, 2)}\n`);
        console.log(`entry ${entry.id}: ${entry.status} actual=${entry.actual_usd}`);
      } else if (sub === 'status') {
        console.log(JSON.stringify(ledgerStatus(ledger), null, 2));
      } else fail(`unknown ledger subcommand ${sub}`);
    }
  } else {
    usage();
    process.exit(1);
  }
} catch (error) {
  fail(error?.message ?? String(error));
}
