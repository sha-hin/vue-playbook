// Shared by the checker and the build: which code blocks belong to the course app, what the app's
// files are at each block, and the key a block's recorded result is stored under.
//
// The course builds one app, `bookings`, from the create-vue scaffold in build/fixtures/scaffold.
// A block with `project: true` is a complete file of that app at `path` (e.g. 'src/App.vue'). Reading the
// lessons in order, each such block replaces that file, so the app's state at any block is the scaffold
// plus every project file shown so far. A `broken` block is checked on top of that state but does not
// change it, so the next block starts from the last version that worked; `keep: true` keeps a broken
// file anyway (a change in one file that the next block fixes in another). A practice solution
// (`aside: true`) is checked on top of the state and never changes it either.
//
// Change a block, or anything shown before it, and its key changes, so the build refuses to show a stale
// error or an old demo.

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const SCAFFOLD = join(ROOT, 'build', 'fixtures', 'scaffold');
// Week 6 builds a second app, from the Laravel Vue starter kit (a lesson with `app: 'laravel'`). Each app
// has its own files, followed separately.
export const LARAVEL = join(ROOT, 'build', 'fixtures', 'laravel');
export const FIXTURES = { bookings: SCAFFOLD, laravel: LARAVEL };
export const appOf = body => body.app || 'bookings';

// Every block with code, in reading order, wherever it sits in a lesson.
export function codeBlocks(lesson) {
  const out = [];
  const walk = o => {
    if (Array.isArray(o)) return o.forEach(walk);
    if (!o || typeof o !== 'object') return;
    if (typeof o.code === 'string') out.push(o);
    for (const [k, v] of Object.entries(o)) if (k !== 'code' && k !== 'result' && k !== 'prev') walk(v);
  };
  walk(lesson);
  return out;
}

const BY_EXT = { vue: 'vue', ts: 'ts', mts: 'ts', css: 'css', html: 'html', json: 'json', js: 'js', mjs: 'js' };
export const langOf = b => b.lang || BY_EXT[(b.path || '').replace(/ \(.*\)$/, '').split('.').pop()] || 'text';

// The file inside the app: the shown path without a note such as " (part of)".
export const filePathOf = b => (b.path || '').replace(/ \(.*\)$/, '').trim();

export const isProject = b => !!b.project && !b.fragment;

// The scaffold's own files, as create-vue wrote them (package-lock.json left out: it is not shown and
// only the checker's install uses it).
// For the Laravel app: the starter kit's files as `laravel new` wrote them, lock files and images left out.
export function scaffoldFiles(app = 'bookings') {
  const root = FIXTURES[app];
  const files = {};
  const walk = dir => {
    for (const name of readdirSync(dir)) {
      const full = join(dir, name);
      if (statSync(full).isDirectory()) { walk(full); continue; }
      const rel = relative(root, full);
      if (rel === 'package-lock.json' || rel === 'composer.lock' || /\.(ico|png)$/.test(name)) continue;
      files[rel] = readFileSync(full, 'utf8');
    }
  };
  walk(root);
  return files;
}
const fixtureHash = app => {
  const h = createHash('sha256');
  for (const [p, c] of Object.entries(scaffoldFiles(app)).sort()) h.update(`${p}\0${c}\0`);
  h.update(readFileSync(join(FIXTURES[app], 'package-lock.json')));
  if (app === 'laravel') h.update(readFileSync(join(LARAVEL, 'composer.lock')));
  else h.update(readFileSync(join(ROOT, 'build', 'fixtures', 'deps', 'package-lock.json')));
  return h.digest('hex');
};
const FIXTURE_HASH = { bookings: fixtureHash('bookings'), laravel: fixtureHash('laravel') };

const stateHash = (files, app) => {
  const h = createHash('sha256').update(FIXTURE_HASH[app]);
  for (const [p, c] of Object.entries(files).sort()) h.update(`${p}\0${c === null ? '\u0001deleted' : c}\0`);
  return h.digest('hex');
};

// Walks the pages in reading order and gives each project block:
//   b.files: the app's files written by lessons so far, this block included (null = deleted);
//   b.key:   the key its result is recorded under.
// pages: [[name, body], ...] in reading order.
// A practice solution that spans files: blocks with the same `aside: 'name'` build on each other, on top
// of the app, and the app goes on without all of them.
export function timeline(pages) {
  const byApp = { bookings: {}, laravel: {} };
  const asides = {};
  for (const [, body] of pages) {
    const app = appOf(body);
    for (const b of codeBlocks(body)) {
      if (!isProject(b)) continue;
      b.app = app;
      const files = byApp[app];
      const base = typeof b.aside === 'string' && asides[b.aside] ? asides[b.aside] : files;
      const next = { ...base, [filePathOf(b)]: b.code };
      if (typeof b.aside === 'string') asides[b.aside] = next;
      for (const p of b.remove || []) next[p] = null;
      b.files = next;
      b.key = createHash('sha256').update(JSON.stringify({
        state: stateHash(next, app), file: filePathOf(b), broken: b.broken || null, expect: b.expect || null,
        demo: b.demo ? true : null, ...(b.build ? { build: true } : {}), ...(b.test ? { test: true } : {}), ...(b.run ? { run: b.run } : {}), ...(b.serve ? { serve: b.serve } : {}), ...(b.demo && b.demo.paths ? { paths: b.demo.paths } : {}),
      })).digest('hex').slice(0, 16);
      if ((!b.broken || b.keep) && !b.aside) byApp[app] = next;
    }
  }
  return byApp.bookings;
}
