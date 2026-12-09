import { abs, readYaml, loadCatalog, idsOf, loadSchemas, schemaErrors, reportErrors } from './lib/common.mjs';
import { validateQualityDocument } from './lib/rules.mjs';

const catalog = loadCatalog();
const quality = readYaml(abs('catalog', 'quality.yaml'));
const schemas = loadSchemas();
const errors = schemaErrors(schemas.quality, quality);
for (const err of validateQualityDocument(quality, idsOf(catalog))) errors.push(err);
reportErrors('quality', errors);
