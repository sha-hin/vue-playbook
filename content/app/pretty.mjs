// Formats a block that a lesson puts together from pieces, with the app's own Prettier settings, so
// what the page shows is exactly what `npm run format` would leave. fmt.mjs cannot rewrite such blocks
// in place, so they pass through here instead. Prettier comes from the checker's install of the app's
// dependencies: run node build/check.mjs once first.

import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const prettier = await import(pathToFileURL(join(tmpdir(), 'vue-playbook', 'deps', 'node_modules', 'prettier', 'index.mjs')).href);
const config = JSON.parse(readFileSync(join(ROOT, 'build', 'fixtures', 'scaffold', '.prettierrc.json'), 'utf8'));
delete config.$schema;

const PARSERS = { vue: 'vue', ts: 'typescript', css: 'css' };

/** `code` as Prettier formats it; `lang` is 'vue', 'ts' or 'css'. */
export async function pretty(code, lang) {
  return (await prettier.format(code, { ...config, parser: PARSERS[lang] })).replace(/\n$/, '');
}
