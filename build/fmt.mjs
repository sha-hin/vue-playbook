// Formats every Vue, TypeScript and CSS block in the lessons with Prettier, in place, using the
// scaffold's own .prettierrc.json, so the code on the site is exactly what the app's `npm run format`
// produces. Run it before check.mjs whenever you change code.
//
//   node build/fmt.mjs
//
// A block's code is replaced where it appears verbatim in its lesson file (inside String.raw`…`, or in
// the ´ form of the lesson's js`…` helper, where ´ stands for a backtick and §{ for ${).

import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { ROOT, SCAFFOLD, codeBlocks, langOf } from './blocks.mjs';

const DIR = join(ROOT, 'content', 'lessons');
const DEPS = join(tmpdir(), 'vue-playbook', 'deps');
let prettier;
try { prettier = await import(pathToFileURL(join(DEPS, 'node_modules', 'prettier', 'index.mjs')).href); }
catch { console.error('Prettier is not installed yet: run node build/check.mjs once (it installs the scaffold’s dependencies).'); process.exit(1); }
const config = JSON.parse(readFileSync(join(SCAFFOLD, '.prettierrc.json'), 'utf8'));
delete config.$schema;
const PARSER = { vue: 'vue', ts: 'typescript', css: 'css', html: 'html' };

let changed = 0;
const problems = [];
const tick = t => t.replaceAll('`', '´').replaceAll('${', '§{');

for (const name of readdirSync(DIR).filter(f => f.endsWith('.mjs')).sort()) {
  const file = join(DIR, name);
  let src = readFileSync(file, 'utf8');
  const lesson = (await import(`${pathToFileURL(file).href}?t=${Date.now()}`)).default;
  for (const b of codeBlocks(lesson)) {
    const parser = PARSER[langOf(b)];
    if (!parser || b.fragment || b.noFormat) continue;
    let out;
    try { out = (await prettier.format(b.code, { ...config, parser })).replace(/\n$/, ''); }
    catch (e) { if (!b.broken) problems.push(`${name}: ${b.path}: Prettier cannot parse it:\n${e.message}`); continue; }
    const code = b.code.replace(/\n$/, '');
    if (out === code) continue;
    if (src.includes(code)) { src = src.split(code).join(out); changed++; continue; }
    if (src.includes(tick(code))) { src = src.split(tick(code)).join(tick(out)); changed++; continue; }
    problems.push(`${name}: ${b.path}: the code is not written verbatim in the file; format it by hand.`);
  }
  writeFileSync(file, src);
}

if (problems.length) { console.error(problems.join('\n\n')); process.exit(1); }
console.log(`Prettier: ${changed} block${changed === 1 ? '' : 's'} reformatted.`);
