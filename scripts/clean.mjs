import { rm } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const generatedPaths = ['.next', '.next-desktop', 'out'];

await Promise.all(generatedPaths.map(path => rm(join(root, path), { recursive: true, force: true })));
console.log(`Removed ${generatedPaths.join(', ')}.`);
