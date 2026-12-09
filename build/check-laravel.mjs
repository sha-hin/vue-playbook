// Checks every version of the Week 6 app, the Laravel Vue starter kit (build/fixtures/laravel), the way
// the kit checks itself: `composer ci:check` runs npm run check, npm run types:check, Pint, PHPStan and
// Pest; this runs the same tools one by one, after `npm run build`, so each report can be shown alone.
//
// For each project block of a lesson with `app: 'laravel'`:
//   - the app is the starter kit plus every file shown so far (build/blocks.mjs);
//   - `broken: 'types'` (vue-tsc), 'lint' (npm run check), 'phpstan', 'pint', 'unit' (Vitest) or 'test' (Pest) must fail
//     that tool, with `expect` in its report, and pass every tool before it;
//   - `test: true` records what `php artisan test` prints;
//   - `run: 'php artisan …'` runs an artisan command and records what it prints;
//   - `serve: [{ path, inertia?, show? }]` starts `php artisan serve` on a freshly seeded database and
//     records what it answers: with the Inertia headers for `inertia: true`, or for `show: 'page'` the
//     page object in the HTML of a first visit; `trim: 'props.bookings'` keeps two items of a long list.
//     `only: [props], component` makes it a partial reload.
//     `pick: 'props.errors'` shows one part of the JSON; `show: 'status'` only the status code.
//     `method: 'POST', body` sends a form as Inertia does and follows the redirect, for `inertia: true`.
//     `serveSsr: true` renders first visits with Inertia's SSR server; `grep: '…'` shows parts of the HTML;
//     `show: 'conflict'` shows a 409 and its X-Inertia-Location; `version` sends an old asset version.
//     `serveAs: { email, password }` signs in first, and the commands shown read its cookies.txt;
//   - `defer: true` writes the file without checking it: the next block checks everything.
// Results go into content/generated/outputs.json next to the Vue app's.
//
//   node build/check-laravel.mjs          check the blocks whose result is missing or stale
//   node build/check-laravel.mjs --all    check every block again

import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, relative } from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { ROOT, LARAVEL, codeBlocks, isProject, timeline, scaffoldFiles } from './blocks.mjs';
import { SETUP, LESSONS } from '../content/course.mjs';

const OUT = join(ROOT, 'content', 'generated', 'outputs.json');
const ALL = process.argv.includes('--all');
const WORK = join(tmpdir(), 'vue-playbook', 'laravel');

// Kept between blocks: installs, the local database and what the tools generate.
const KEEP = ['vendor', 'node_modules', '.env', 'database/database.sqlite', 'storage', 'bootstrap/cache', 'bootstrap/ssr',
  'public/build', 'public/hot', 'public/fonts-manifest.dev.json', 'resources/js/actions', 'resources/js/routes',
  'resources/js/wayfinder', '.phpunit.cache', '.phpunit.result.cache'];

// The tools as a reader runs them: no colours, a fixed width, and none of the variables that make
// Laravel's tools answer an AI agent in JSON.
const ENV = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(CLAUDE|AI_AGENT|CCR_|CODEX|CURSOR|GEMINI|OPENCODE)/.test(k)));
Object.assign(ENV, { NO_COLOR: '1', FORCE_COLOR: '0', COLUMNS: '100', COMPOSER_ALLOW_SUPERUSER: '1', NODE_USE_ENV_PROXY: '1' });

const clean = s => s
  .replace(/\x1b\[[0-9;?]*[A-Za-z]/g, '')
  .replaceAll(`${WORK}/`, '').replaceAll(WORK, '.')
  .replace(/[ \t]+$/gm, '')
  .replace(/\n{3,}/g, '\n\n')
  .replace(/^\s*\n/, '')
  .trimEnd();
const run = (cmd, args, opts = {}) => {
  const r = spawnSync(cmd, args, { cwd: WORK, encoding: 'utf8', env: ENV, maxBuffer: 64 * 1024 * 1024, ...opts });
  if (r.error) throw r.error;
  return { exit: r.status, out: clean(`${r.stdout}${r.stderr}`) };
};
const fail = (where, msg, out) => { keepProgress(); console.error(`\n✗ ${where}: ${msg}${out ? `\n\n${out}\n` : ''}`); process.exit(1); };

const load = async file => (await import(pathToFileURL(join(ROOT, 'content', file)).href)).default;
const pages = [[SETUP.slug, await load(`lessons/${SETUP.slug}.mjs`)]];
for (const l of LESSONS.filter(l => l.ready)) pages.push([l.slug, await load(`lessons/${l.slug}.mjs`)]);
timeline(pages);

const previous = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : {};
const results = {};
const keepProgress = () => writeFileSync(OUT, `${JSON.stringify({ ...JSON.parse(readFileSync(OUT, 'utf8')), ...results }, null, 1)}\n`);
let checked = 0, reused = 0;

const KIT = scaffoldFiles('laravel');
const kept = rel => KEEP.some(k => rel === k || rel.startsWith(`${k}/`));

// Makes WORK the starter kit plus `files`, leaving the installs and generated files alone.
function writeApp(files) {
  mkdirSync(WORK, { recursive: true });
  const want = { ...KIT };
  for (const name of ['package-lock.json', 'composer.lock']) want[name] = readFileSync(join(LARAVEL, name), 'utf8');
  for (const [p, c] of Object.entries(files)) {
    if (c === null) delete want[p]; else want[p] = c.replace(/\n?$/, '\n');
  }
  const walk = dir => {
    for (const name of readdirSync(dir)) {
      const full = join(dir, name);
      const rel = relative(WORK, full);
      if (kept(rel)) continue;
      if (statSync(full).isDirectory()) { walk(full); continue; }
      if (!(rel in want) && !/\.(ico|png)$/.test(name)) rmSync(full);
    }
  };
  walk(WORK);
  for (const [p, c] of Object.entries(want)) {
    const full = join(WORK, p);
    if (existsSync(full) && readFileSync(full, 'utf8') === c) continue;
    mkdirSync(dirname(full), { recursive: true });
    writeFileSync(full, c);
  }
  for (const name of readdirSync(LARAVEL, { recursive: true })) {
    if (/\.(ico|png)$/.test(name) && !existsSync(join(WORK, name))) cpSync(join(LARAVEL, name), join(WORK, name));
  }
}

// composer install and npm ci again whenever their lock files change, as a reader would after a pull.
function install(where) {
  const stamp = file => createHash('sha256').update(readFileSync(join(WORK, file))).digest('hex');
  for (const [lock, dir, cmd, args] of [
    ['composer.lock', 'vendor', 'composer', ['install', '--no-interaction', '--no-progress']],
    ['package-lock.json', 'node_modules', 'npm', ['ci', '--no-audit', '--no-fund']],
  ]) {
    const marker = join(WORK, dir, '.lock-stamp');
    if (existsSync(marker) && readFileSync(marker, 'utf8') === stamp(lock)) continue;
    console.log(`  ${cmd} ${args[0]}…`);
    const r = run(cmd, args);
    if (r.exit !== 0) fail(where, `${cmd} ${args[0]} fails`, r.out);
    writeFileSync(marker, stamp(lock));
  }
  if (!existsSync(join(WORK, '.env'))) {
    cpSync(join(WORK, '.env.example'), join(WORK, '.env'));
    const key = run('php', ['artisan', 'key:generate', '--no-interaction']);
    if (key.exit !== 0) fail(where, 'php artisan key:generate fails', key.out);
  }
  if (!existsSync(join(WORK, 'database', 'database.sqlite'))) writeFileSync(join(WORK, 'database', 'database.sqlite'), '');
}

// The tools in the order composer ci:check runs them, after the build that generates Wayfinder's files.
const TOOLS = [
  { name: 'build', label: '$ npm run build', cmd: ['npm', ['run', 'build']] },
  { name: 'lint', label: '$ npm run check', cmd: ['npm', ['run', 'check']], lang: 'eslint' },
  { name: 'types', label: '$ npm run types:check', cmd: ['npm', ['run', 'types:check']], lang: 'tsc' },
  { name: 'pint', label: '$ vendor/bin/pint --test', cmd: ['vendor/bin/pint', ['--parallel', '--test']] },
  { name: 'phpstan', label: '$ vendor/bin/phpstan analyse', cmd: ['vendor/bin/phpstan', ['analyse', '--no-progress', '--memory-limit=1G']] },
  { name: 'unit', label: '$ npm run test:unit', cmd: ['npm', ['run', 'test:unit']], when: () => 'test:unit' in JSON.parse(readFileSync(join(WORK, 'package.json'), 'utf8')).scripts },
  { name: 'test', label: '$ php artisan test', cmd: ['php', ['artisan', 'test']], lang: 'pest' },
];

// php artisan serve on a fresh, seeded database; asks for each path and records the answers.
async function serve(where, items, as, withSsr = false) {
  const migrated = run('php', ['artisan', 'migrate:fresh', '--seed', '--force', '--no-interaction']);
  if (migrated.exit !== 0) fail(where, 'php artisan migrate:fresh --seed fails', migrated.out);
  const port = 8100 + Math.floor(Math.random() * 500);
  // `serveSsr: true` builds the SSR bundle and starts Inertia's SSR server, as production runs it.
  let ssr = null;
  if (withSsr) {
    const built = run('npm', ['run', 'build:ssr']);
    if (built.exit !== 0) fail(where, 'npm run build:ssr fails', built.out);
    ssr = spawn('php', ['artisan', 'inertia:start-ssr'], { cwd: WORK, env: ENV });
    for (let i = 0; i < 100; i++) {
      try { await fetch('http://127.0.0.1:13714/health'); break; } catch { await new Promise(r => setTimeout(r, 100)); }
    }
  }
  const server = spawn('php', ['artisan', 'serve', `--port=${port}`, '--no-reload'], { cwd: WORK, env: ENV });
  let log = '';
  server.stdout.on('data', d => { log += d; });
  server.stderr.on('data', d => { log += d; });
  try {
    for (let i = 0; i < 100; i++) {
      try { await fetch(`http://127.0.0.1:${port}/up`); break; } catch { await new Promise(r => setTimeout(r, 100)); }
    }
    // A tiny cookie jar, so a signed-in session carries from one request to the next.
    const jar = new Map();
    const keep = response => {
      for (const line of response.headers.getSetCookie()) {
        const [pair] = line.split(';');
        const at = pair.indexOf('=');
        jar.set(pair.slice(0, at), pair.slice(at + 1));
      }
    };
    const cookies = () => [...jar].map(([k, v]) => `${k}=${v}`).join('; ');
    if (as) {
      keep(await fetch(`http://127.0.0.1:${port}/login`, { redirect: 'manual' }));
      const signed = await fetch(`http://127.0.0.1:${port}/login`, {
        method: 'POST', redirect: 'manual',
        headers: { Cookie: cookies(), 'X-XSRF-TOKEN': decodeURIComponent(jar.get('XSRF-TOKEN') ?? ''), 'Content-Type': 'application/json', Accept: 'text/html' },
        body: JSON.stringify(as),
      });
      if (signed.status !== 302) fail(where, `signing in as ${as.email} answers ${signed.status}`, (await signed.text()).slice(0, 2000));
      keep(signed);
    }
    const out = [];
    let version = '';
    for (const item of items) {
      const url = `http://127.0.0.1:${port}${item.path}`;
      if (item.inertia && version === '') {
        const first = await (await fetch(url, { headers: { Cookie: cookies() } })).text();
        const page = /<script data-page="app" type="application\/json">([^<]*)<\/script>/.exec(first);
        if (!page) fail(where, `no Inertia page object in ${item.path}`, first.slice(0, 2000));
        version = JSON.parse(page[1].replaceAll('&quot;', '"').replaceAll('&amp;', '&')).version ?? '';
      }
      // `version: '…'` sends an asset version of its own, as a browser tab opened before a deploy would.
      const sentVersion = item.version ?? version;
      const headers = item.inertia ? { 'X-Inertia': 'true', 'X-Inertia-Version': sentVersion, Accept: 'text/html, application/xhtml+xml' } : {};
      // `only: [props], component` asks for a partial reload, as router.reload({ only }) does.
      const partial = item.only ? { 'X-Inertia-Partial-Data': item.only.join(','), 'X-Inertia-Partial-Component': item.component } : {};
      Object.assign(headers, partial);
      let response;
      if (item.method) {
        // A form sent as Inertia sends it: JSON with the XSRF token, then the redirect followed as a GET,
        // as curl -L does, carrying the session.
        const sent = await fetch(url, {
          method: item.method, redirect: 'manual',
          headers: { ...headers, Cookie: cookies(), 'Content-Type': 'application/json', 'X-XSRF-TOKEN': decodeURIComponent(jar.get('XSRF-TOKEN') ?? '') },
          body: JSON.stringify(item.body),
        });
        keep(sent);
        // A refusal, such as a 403, is the answer itself; a redirect is followed.
        response = sent.status === 302 || sent.status === 303
          ? await fetch(new URL(sent.headers.get('location'), url), { headers: { ...headers, Cookie: cookies() }, redirect: 'manual' })
          : sent;
      } else {
        response = await fetch(url, { headers: { ...headers, Cookie: cookies() }, redirect: 'manual' });
      }
      keep(response);
      const status = item.status ?? 200;
      const body = await response.text();
      if (response.status !== status) fail(where, `${item.path} answers ${response.status}, not ${status}`, body.slice(0, 3000));
      const shownUrl = `http://localhost:8000${item.path}`;
      const withCookies = as ? '-b cookies.txt ' : '';
      const send = item.method
        ? `${item.show === 'status' ? '' : '-L -c cookies.txt '}-X ${item.method} -H "X-XSRF-TOKEN: $XSRF" -H 'Content-Type: application/json' -d '${JSON.stringify(item.body)}' `
        : '';
      if (item.show === 'conflict') {
        const location = response.headers.get('x-inertia-location') ?? '';
        out.push(`$ curl -s ${withCookies}-H 'X-Inertia: true' -H 'X-Inertia-Version: ${sentVersion}' -D - -o /dev/null '${shownUrl}' | grep -i -e '^HTTP' -e '^x-inertia-location'\nHTTP/1.1 ${response.status} ${response.statusText}\nX-Inertia-Location: ${location}`);
      } else if (item.grep) {
        // `grep: '…'` shows the parts of the HTML that match, as `grep -o` prints them.
        const matches = body.match(new RegExp(item.grep, 'g'));
        if (!matches) fail(where, `${item.path}: nothing matches ${item.grep}`, body.slice(0, 3000));
        out.push(`$ curl -s ${withCookies}'${shownUrl}' | grep -oE '${item.grep}'\n${matches.join('\n')}`);
      } else if (item.show === 'status') {
        const asInertia = item.inertia ? `-H 'X-Inertia: true' -H 'X-Inertia-Version: ${version}' ` : '';
        out.push(`$ curl -s ${withCookies}${send}${asInertia}-o /dev/null -w '%{http_code}\\n' '${shownUrl}'\n${response.status}`);
      } else if (item.inertia) {
        // `trim: 'props.bookings'` keeps the first two items of that list, as `jq '.props.bookings |= .[:2]'`.
        const json = JSON.parse(body);
        let filter = '';
        if (item.trim) {
          const keys = item.trim.split('.');
          const parent = keys.slice(0, -1).reduce((o, k) => o?.[k], json);
          if (!Array.isArray(parent?.[keys.at(-1)])) fail(where, `${item.path}: ${item.trim} is not a list`, body.slice(0, 2000));
          parent[keys.at(-1)] = parent[keys.at(-1)].slice(0, 2);
          filter = ` | jq '.${item.trim} |= .[:2]'`;
        }
        // `pick: 'props.errors'` shows only that part, as `jq '.props.errors'`.
        let shown = json;
        if (item.pick) {
          shown = item.pick.split('.').reduce((o, k) => o?.[k], json);
          if (shown === undefined) fail(where, `${item.path}: no ${item.pick} in the answer`, body.slice(0, 2000));
          filter = ` | jq '.${item.pick}'`;
        }
        const pretty = JSON.stringify(shown, null, 2);
        const only = item.only ? `-H 'X-Inertia-Partial-Data: ${item.only.join(',')}' -H 'X-Inertia-Partial-Component: ${item.component}' ` : '';
        out.push(`$ curl -s ${withCookies}${send}-H 'X-Inertia: true' -H 'X-Inertia-Version: ${version}' ${only}'${shownUrl}'${filter || ' | jq'}\n${pretty}`);
      } else if (item.show === 'page') {
        const page = /<script data-page="app" type="application\/json">([^<]*)<\/script>/.exec(body);
        if (!page) fail(where, `no page object in ${item.path}`, body.slice(0, 2000));
        out.push(`$ curl -s ${withCookies}'${shownUrl}' | grep data-page\n${page[0]}`);
      } else {
        out.push(`$ curl -s ${withCookies}'${shownUrl}'\n${body}`);
      }
    }
    // Laravel writes absolute URLs with the host it was asked on; the reader's server is on port 8000.
    return out.join('\n\n').replaceAll(`http://127.0.0.1:${port}`, 'http://localhost:8000').replaceAll(`http:\\/\\/127.0.0.1:${port}`, 'http:\\/\\/localhost:8000');
  } finally {
    server.kill();
    if (ssr) { run('php', ['artisan', 'inertia:stop-ssr']); ssr.kill(); }
  }
}

for (const [name, body] of pages) {
  for (const b of codeBlocks(body)) {
    if (!isProject(b) || b.app !== 'laravel') continue;
    const where = `${name}: ${b.path}`;
    if (!ALL && previous[b.key]) { results[b.key] = previous[b.key]; reused++; continue; }

    writeApp(b.files);
    install(where);
    if (b.defer) { results[b.key] = { ok: true, deferred: true }; checked++; console.log(`· ${where} (checked with the next block)`); continue; }
    const result = { ok: true, reports: [] };
    const want = b.broken || null;
    for (const tool of TOOLS) {
      // The unit tests run once the app has them, as composer ci:check then runs them.
      if (tool.when && !tool.when()) continue;
      const [cmd, args] = tool.cmd;
      const r = run(cmd, args);
      if (tool.name === want) {
        if (r.exit === 0) fail(where, `marked broken by ${tool.name}, but it passes`, r.out);
        if (!r.out.includes(b.expect)) fail(where, `${tool.name} fails, but not with “${b.expect}”`, r.out);
        result.reports.push({ label: tool.label, text: r.out, lang: tool.lang || 'text', kind: 'compiler' });
        break;
      }
      if (r.exit !== 0) fail(where, `${tool.name} fails`, r.out);
      if (tool.name === 'test' && b.test) result.reports.push({ label: tool.label, text: r.out, lang: 'pest' });
    }
    if (want && !TOOLS.some(t => t.name === want)) fail(where, `broken must be one of ${TOOLS.map(t => t.name).join(', ')}`);
    if (!want && b.run) {
      const [cmd, ...args] = b.run.split(' ');
      const r = run(cmd, args);
      if (r.exit !== 0) fail(where, `${b.run} fails`, r.out);
      result.reports.push({ label: `$ ${b.run}`, text: r.out, lang: 'text' });
    }
    if (!want && b.serve) result.reports.push({ label: b.serveLabel || '$ php artisan serve', text: await serve(where, b.serve, b.serveAs, b.serveSsr), lang: b.serveLang || 'json' });

    results[b.key] = result;
    checked++;
    keepProgress();
    console.log(`✓ ${where}`);
  }
}

keepProgress();
console.log(`\nThe Laravel app: ${checked} checked, ${reused} unchanged.`);
