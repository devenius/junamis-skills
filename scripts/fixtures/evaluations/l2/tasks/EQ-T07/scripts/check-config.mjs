import { readFile } from 'node:fs/promises';
import { parse } from 'yaml';

const compose = parse(await readFile(new URL('../docker-compose.yml', import.meta.url), 'utf8'));
if (!compose?.services) throw new Error('docker-compose.yml has no services');
console.log(`compose services: ${Object.keys(compose.services).join(', ')}`);

const config = await readFile(new URL('../netdata.conf', import.meta.url), 'utf8');
const sections = [...config.matchAll(/^\[([^\]]+)\]$/gm)].map((match) => match[1]);
console.log(`netdata.conf sections: ${sections.join(', ')}`);
