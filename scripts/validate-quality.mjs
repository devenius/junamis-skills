import { abs, readYaml, loadCatalog, idsOf, loadSchemas, schemaErrors, reportErrors } from './lib/common.mjs';
import { isIsoDate, validateQualityDocument } from './lib/rules.mjs';

const args = process.argv.slice(2);
const asOfIndex = args.indexOf('--as-of');
const asOf = asOfIndex >= 0 ? args[asOfIndex + 1] : undefined;
if (asOfIndex >= 0 && (!asOf || asOf.startsWith('--') || !isIsoDate(asOf))) {
  console.error('quality: --as-of requires a real YYYY-MM-DD value');
  process.exit(2);
}

const catalog = loadCatalog();
const quality = readYaml(abs('catalog', 'quality.yaml'));
const schemas = loadSchemas();
const errors = schemaErrors(schemas.quality, quality);
for (const err of validateQualityDocument(quality, idsOf(catalog), { asOf })) errors.push(err);
reportErrors('quality', errors);
