// Checks every file of the course app the way its own scripts would, and records what really happens.
// For each project block (see blocks.mjs), the app is written out at that point of the course and:
//   - Prettier must find the files the lessons wrote already formatted (run node build/fmt.mjs first);
//   - oxlint and ESLint (the scaffold's `npm run lint`, without --fix) must report nothing;
//   - vue-tsc (`npm run type-check`) must pass;
//   - a block marked `broken: 'types'` must fail vue-tsc, with `expect` (e.g. 'TS2339') in the output;
//   - a block marked `broken: 'lint'` must type-check but fail ESLint, with `expect` (a rule name) in it;
//   - a block with `defer: true` is written into the app, and checked with the next block;
//   - a block with `demo` is built with `vite build`, and the built app is kept in demos/<key>/, where the
//     lesson page runs it in a frame (in the app's demo mode, once it has a .env.demo);
//   - once the app has tests (a vitest.config.ts and files in src/__tests__/), `vitest run` must pass for
//     every block; `test: true` records its report, and `broken: 'test'` must type-check and lint but
//     fail a test, with `expect` (a test's name) in the report;
//   - in an app with a server (server.ts, src/entry-server.ts), a block with `serve: [paths]` builds it,
//     starts the server in production (in the demo mode, with the mock API, once there is one) and records what it sends for each path; its demo is the pages
//     the server renders, saved as files (`demo.paths`, '/' always included); `broken: 'server'` must
//     type-check and lint, and its server must log `expect` while it answers;
//   - a block with `run: 'node <file>'` runs it in the app with Node.js and records what it prints;
//   - a block with `build: true` also records what `npm run build-only` (vite build) prints, to show the
//     chunks it makes.
// The recorded output goes to content/generated/outputs.json, and the site shows exactly that text.
// The build refuses to run if a block has no recorded result.
//
//   node build/check.mjs          # only blocks that changed since the last run
//   node build/check.mjs --all    # every block again

import { writeFileSync, readFileSync, mkdirSync, rmSync, existsSync, cpSync, symlinkSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { ROOT, SCAFFOLD, codeBlocks, isProject, timeline, scaffoldFiles } from './blocks.mjs';
import { SETUP, LESSONS } from '../content/course.mjs';

// On a failure, what was checked before it is kept, so the next run starts from there.
let keepProgress = () => {};
// A server a check started, stopped if the check fails while it runs.
let activeServer = null;
const OUT = join(ROOT, 'content', 'generated', 'outputs.json');
const DEMOS = join(ROOT, 'demos');
const DEMO_BASE = '/vue-playbook/demos/';
const ALL = process.argv.includes('--all');
const WORK = join(tmpdir(), 'vue-playbook', 'bookings');
const DEPS = join(tmpdir(), 'vue-playbook', 'deps');

// The whole site is checked on one Node.js line, the current LTS (create-vue 3.24 itself accepts
// ^22.18.0 || >=24.12.0). After moving to a new line, change NODE_MAJOR and run with --all.
const NODE_MAJOR = 26;
if (Number(process.versions.node.split('.')[0]) !== NODE_MAJOR) {
  console.error(`This site is checked on Node.js ${NODE_MAJOR}; this is ${process.versions.node}.`);
  process.exit(1);
}

// One install of every package any version of the app uses (build/fixtures/deps: the scaffold's
// dependencies plus those the lessons add with npm install), shared by every check.
const DEPS_FIXTURE = join(ROOT, 'build', 'fixtures', 'deps');
{
  const lock = readFileSync(join(DEPS_FIXTURE, 'package-lock.json'));
  const stamp = createHash('sha256').update(lock).update(readFileSync(join(DEPS_FIXTURE, 'package.json'))).digest('hex');
  const marker = join(DEPS, '.stamp');
  if (!existsSync(marker) || readFileSync(marker, 'utf8') !== stamp) {
    rmSync(DEPS, { recursive: true, force: true });
    mkdirSync(DEPS, { recursive: true });
    cpSync(join(DEPS_FIXTURE, 'package.json'), join(DEPS, 'package.json'));
    cpSync(join(DEPS_FIXTURE, 'package-lock.json'), join(DEPS, 'package-lock.json'));
    console.log('Installing the scaffold’s dependencies (npm ci)…');
    // npm 11, the npm of Node.js 26, which wrote the lock file: npm 10 reads it as incomplete.
    const r = spawnSync('npx', ['--yes', 'npm@11.21.3', 'ci', '--no-audit', '--no-fund'], { cwd: DEPS, encoding: 'utf8' });
    if (r.status !== 0) { console.error(r.stdout + r.stderr); process.exit(1); }
    writeFileSync(marker, stamp);
  }
}

const load = async file => (await import(pathToFileURL(join(ROOT, 'content', file)).href)).default;
const pages = [[SETUP.slug, await load(`lessons/${SETUP.slug}.mjs`)]];
for (const l of LESSONS.filter(l => l.ready)) pages.push([l.slug, await load(`lessons/${l.slug}.mjs`)]);
timeline(pages);

const SCAFFOLD_FILES = scaffoldFiles();
const withNewline = code => code.replace(/\n?$/, '\n');
const previous = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : {};
const results = {};
let checked = 0, reused = 0;
keepProgress = () => writeFileSync(OUT, `${JSON.stringify({ ...previous, ...results }, null, 1)}\n`);

const bin = name => join(DEPS, 'node_modules', '.bin', name);
const clean = s => s
  .replace(/\x1b\[[0-9;]*m/g, '')                       // colours
  .replaceAll(`file://${WORK}/`, '').replaceAll(`${WORK}/`, '').replaceAll(WORK, '.')        // absolute paths, as the reader's terminal shows them relative
  .replaceAll('../deps/node_modules/', 'node_modules/').replaceAll(`${DEPS}/node_modules/`, 'node_modules/')   // the shared install, as the app's own node_modules
  .replace(/[ \t]+$/gm, '')
  .replace(/\n{3,}/g, '\n\n')
  .trim();
const sh = (cmd, args) => {
  const r = spawnSync(bin(cmd), args, { cwd: WORK, encoding: 'utf8', env: { ...process.env, FORCE_COLOR: '0', NO_COLOR: '1' } });
  if (r.error) throw r.error;
  return { exit: r.status, out: clean(`${r.stdout}${r.stderr}`) };
};

function writeApp(files) {
  rmSync(WORK, { recursive: true, force: true });
  mkdirSync(dirname(WORK), { recursive: true });
  cpSync(SCAFFOLD, WORK, { recursive: true });
  for (const [p, code] of Object.entries(files)) {
    const full = join(WORK, p);
    if (code === null) { rmSync(full, { force: true }); continue; }
    mkdirSync(dirname(full), { recursive: true });
    writeFileSync(full, withNewline(code));
  }
  symlinkSync(join(DEPS, 'node_modules'), join(WORK, 'node_modules'), 'dir');
}

const fail = (where, msg, out) => { keepProgress(); activeServer?.kill(); console.error(`\n✗ ${where}: ${msg}${out ? `\n\n${out}\n` : ''}`); process.exit(1); };

// The client and the server build of an app with a server, into its dist/, for `base`.
function ssrBuild(where, base, mode) {
  for (const args of [['--outDir', 'dist/client'], ['--ssr', 'src/entry-server.ts', '--outDir', 'dist/server']]) {
    const built = sh('vite', ['build', ...mode, '--base', base, ...args, '--emptyOutDir', '--logLevel', 'warn']);
    if (built.exit !== 0) fail(where, 'vite build fails', built.out);
    if (built.out) fail(where, 'vite build warns', built.out);
  }
}

// Starts the app's server in production, asks it for each path, and hands each answer to `use`. Any
// answer that is not a 200, and anything the server logs besides its start line, fails the check.
// `items`: paths, or { path, status, show } with the status expected (200 unless said) and what to show.
// With `serverLog`, what the server logs is returned instead of failing the check.
async function servePages(where, base, items, use, serverLog = false) {
  const port = 5300 + Math.floor(Math.random() * 600);
  const server = spawn(process.execPath, ['server.ts'], { cwd: WORK, env: { ...process.env, NODE_ENV: 'production', PORT: String(port), BASE: base } });
  activeServer = server;
  let log = '';
  server.stdout.on('data', d => { log += d; });
  server.stderr.on('data', d => { log += d; });
  try {
    for (let i = 0; !log.includes('Server started') && i < 100; i++) await new Promise(r => setTimeout(r, 100));
    if (!log.includes('Server started')) fail(where, 'the server does not start', log);
    const out = [];
    for (const raw of items) {
      const item = typeof raw === 'string' ? { path: raw } : raw;
      const status = item.status ?? 200;
      const response = await fetch(`http://localhost:${port}${base.replace(/\/$/, '')}${item.path}`);
      if (response.status !== status) fail(where, `the server answers ${response.status} for ${item.path}, not ${status}`, `${await response.text()}\n\n${log}`);
      const used = await use(item, response);
      if (used !== null) out.push(used);
    }
    // Give the server a moment to finish what it logs about the last request.
    await new Promise(r => setTimeout(r, 200));
    const extra = log.split('\n').filter(line => line.trim() !== '' && !line.startsWith('Server started'));
    if (serverLog) return { out: out.join('\n\n'), log: clean(extra.join('\n')) };
    if (extra.length) fail(where, 'the server logs while it renders', extra.join('\n'));
    return out.join('\n\n');
  } finally {
    server.kill();
    activeServer = null;
  }
}

// What a lesson shows of one answer, as the curl command that shows the same.
async function curlOutput(item, response) {
  const url = `http://localhost:5173${item.path}`;
  const body = await response.text();
  if (item.show === 'status') return `$ curl -s -o /dev/null -w '%{http_code}\\n' ${url}\n${response.status}`;
  if (item.show === 'head') {
    const lines = body.split('\n').filter(line => /<title>|name="description"|property="og:/.test(line)).map(line => line.trim());
    return `$ curl -s ${url} | grep -E '<title>|description|og:'\n${lines.join('\n')}`;
  }
  return `$ curl -s ${url}\n${body}`;
}

const htmlFiles = dir => existsSync(dir) ? readdirSync(dir, { recursive: true }).filter(f => f.endsWith('index.html')).map(f => join(dir, f)) : [];

for (const [name, body] of pages) {
  for (const b of codeBlocks(body)) {
    // The Laravel app has its own checker, build/check-laravel.mjs.
    if (!isProject(b) || b.app === 'laravel') continue;
    const where = `${name}: ${b.path}${b.broken ? ` (broken: ${b.broken})` : ''}`;
    // A file that only works with the next block (a module whose callers change next) is written into
    // the app but checked with that block: `defer: true`.
    if (b.defer) { results[b.key] = { deferred: true }; continue; }
    if (!ALL && previous[b.key] && (!b.demo || existsSync(join(DEMOS, b.key, 'index.html')))) { results[b.key] = previous[b.key]; reused++; continue; }
    writeApp(b.files);

    // What the app's own `npm run format` covers, src/, in the files the lessons changed (create-vue
    // leaves its own files unformatted until the first `npm run format`).
    const written = Object.entries(b.files).filter(([p, c]) => c !== null && p.startsWith('src/') && withNewline(c) !== SCAFFOLD_FILES[p]).map(([p]) => p);
    const fmt = written.length ? sh('prettier', ['--check', ...written]) : { exit: 0 };
    if (fmt.exit !== 0) {
      // What Prettier would change, so a block put together from pieces can be fixed by hand.
      const diffs = written.map(p => {
        const pretty = spawnSync(bin('prettier'), [p], { cwd: WORK, encoding: 'utf8' }).stdout;
        return spawnSync('diff', ['-u', p, '-'], { cwd: WORK, input: pretty, encoding: 'utf8' }).stdout;
      }).filter(Boolean).join('\n');
      fail(where, 'not Prettier-formatted: run node build/fmt.mjs', `${fmt.out}\n\n${diffs}`);
    }

    const types = sh('vue-tsc', ['--build', '--force', '--pretty']);
    const oxlint = sh('oxlint', ['.']);
    const eslint = sh('eslint', ['.']);
    const lintOk = oxlint.exit === 0 && eslint.exit === 0 && !/\bwarning\b/.test(eslint.out);
    const result = {};

    if (b.broken === 'types') {
      if (types.exit === 0) fail(where, 'marked broken, but vue-tsc passes');
      if (!types.out.includes(b.expect)) fail(where, `vue-tsc fails, but not with “${b.expect}”`, types.out);
      result.types = types.out;
      if (eslint.exit !== 0) result.lint = eslint.out;
    } else if (b.broken === 'lint') {
      if (types.exit !== 0) fail(where, 'marked broken by lint, but it does not type-check', types.out);
      if (eslint.exit === 0) fail(where, 'marked broken by lint, but ESLint passes');
      if (!eslint.out.includes(b.expect)) fail(where, `ESLint fails, but not with “${b.expect}”`, eslint.out);
      result.lint = eslint.out;
    } else if (b.broken === 'test') {
      if (types.exit !== 0) fail(where, 'marked broken by a test, but it does not type-check', types.out);
      if (!lintOk) fail(where, 'marked broken by a test, but oxlint or ESLint complains', [oxlint.out, eslint.out].filter(Boolean).join('\n\n'));
    } else if (b.broken === 'server') {
      if (types.exit !== 0) fail(where, 'marked broken on the server, but it does not type-check', types.out);
      if (!lintOk) fail(where, 'marked broken on the server, but oxlint or ESLint complains', [oxlint.out, eslint.out].filter(Boolean).join('\n\n'));
      if (!b.serve) fail(where, "broken: 'server' needs serve");
    } else if (b.broken) {
      fail(where, `broken must be 'types', 'lint', 'test' or 'server', not ${JSON.stringify(b.broken)}`);
    } else {
      if (types.exit !== 0) fail(where, 'vue-tsc fails', types.out);
      if (!lintOk) fail(where, 'oxlint or ESLint complains', [oxlint.out, eslint.out].filter(Boolean).join('\n\n'));
      result.ok = true;
    }

    const hasTests = 'vitest.config.ts' in b.files && Object.keys(b.files).some(p => p.startsWith('src/__tests__/') && b.files[p] !== null);
    if (b.broken === 'test' && !hasTests) fail(where, 'marked broken by a test, but the app has no tests');
    if (hasTests && b.broken !== 'types' && b.broken !== 'lint') {
      const tested = sh('vitest', ['run', '--reporter=verbose']);
      if (b.broken === 'test') {
        if (tested.exit === 0) fail(where, 'marked broken by a test, but every test passes', tested.out);
        if (!tested.out.includes(b.expect)) fail(where, `a test fails, but not “${b.expect}”`, tested.out);
        result.test = tested.out.trim();
        result.testFailed = true;
      } else {
        if (tested.exit !== 0) fail(where, 'a test fails', tested.out);
        if (b.test) result.test = tested.out.trim();
      }
    }

    if (b.run) {
      // A command the lesson runs in the app, such as a Node.js script: what it prints is shown.
      const [cmd, ...args] = b.run.split(' ');
      if (cmd !== 'node') fail(where, `run only supports node, not ${cmd}`);
      const ran = spawnSync(process.execPath, args, { cwd: WORK, encoding: 'utf8', env: { ...process.env, NO_COLOR: '1' } });
      if (ran.status !== 0) fail(where, `${b.run} fails`, `${ran.stdout}${ran.stderr}`);
      result.run = clean(`${ran.stdout}${ran.stderr}`).trim();
    }

    if (b.build) {
      // Into the app's own dist/, as npm run build-only does; only the time it took varies between runs.
      const built = sh('vite', ['build']);
      rmSync(join(WORK, 'dist'), { recursive: true, force: true });
      if (built.exit !== 0) fail(where, 'vite build fails', built.out);
      result.build = built.out.trim();
    }

    // An app with a server (server.ts and src/entry-server.ts) is built and served the way its own
    // npm run build and npm run preview do, and what the server sends is what the lesson shows.
    const ssr = 'server.ts' in b.files && 'src/entry-server.ts' in b.files;
    const mode = '.env.demo' in b.files ? ['--mode', 'demo'] : [];
    if (b.serve) {
      if (!ssr) fail(where, 'serve needs an app with server.ts and src/entry-server.ts');
      ssrBuild(where, '/', mode);
      if (b.broken === 'server') {
        // A version that fails on the server: what it sends, and what the server logs, which must say `expect`.
        const { out, log } = await servePages(where, '/', b.serve, curlOutput, true);
        if (!log.includes(b.expect)) fail(where, `the server log does not say “${b.expect}”`, log);
        result.serve = `${out}\n\n# What the server logs:\n${log}`;
      } else {
        result.serve = await servePages(where, '/', b.serve, curlOutput);
      }
    }

    if (b.demo) {
      const outDir = join(DEMOS, b.key);
      const base = `${DEMO_BASE}${b.key}/`;
      if (ssr) {
        // On a static host there is no server: the pages are rendered once, the way the server renders
        // them, and saved as files (static generation). The browser then hydrates them as usual.
        ssrBuild(where, base, mode);
        rmSync(outDir, { recursive: true, force: true });
        cpSync(join(WORK, 'dist', 'client'), outDir, { recursive: true });
        const paths = ['/', ...((b.demo.paths || []).filter(p => p !== '/'))];
        await servePages(where, base, paths, async ({ path }, response) => {
          const file = join(outDir, ...path.split('/').filter(Boolean), 'index.html');
          mkdirSync(dirname(file), { recursive: true });
          writeFileSync(file, await response.text());
          return null;
        });
      } else {
        // Built for the folder it is served from, so the router's history and absolute urls work in it.
        // In the app's demo mode once it has one (.env.demo): a production build has no mock API to answer.
        const built = sh('vite', ['build', ...mode, '--base', base, '--outDir', outDir, '--emptyOutDir', '--logLevel', 'warn']);
        if (built.exit !== 0) fail(where, 'vite build fails', built.out);
        if (built.out) fail(where, 'vite build warns', built.out);
      }
      // A demo is part of a lesson, not a page of its own: search engines leave it out.
      for (const index of htmlFiles(outDir)) writeFileSync(index, readFileSync(index, 'utf8').replace('<head>', '<head>\n    <meta name="robots" content="noindex">'));
      result.demo = true;
    }
    results[b.key] = result;
    checked++;
    keepProgress();
    process.stdout.write(`✓ ${where}\n`);
  }
}

// Demos nobody shows any more are removed, so the site never serves an app the lessons do not.
if (existsSync(DEMOS)) for (const dir of readdirSync(DEMOS)) if (!results[dir]?.demo) rmSync(join(DEMOS, dir), { recursive: true, force: true });

mkdirSync(dirname(OUT), { recursive: true });
// The Laravel app's results are build/check-laravel.mjs's to keep: carry them over as they are.
for (const [, body] of pages) {
  for (const b of codeBlocks(body)) if (isProject(b) && b.app === 'laravel' && previous[b.key]) results[b.key] = previous[b.key];
}
writeFileSync(OUT, `${JSON.stringify(results, null, 1)}\n`);
console.log(`\nChecked ${checked} blocks, reused ${reused} unchanged results.`);
