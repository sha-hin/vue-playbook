# CLAUDE.md: writing Vue Playbook lessons

## The course
- Follows the 6-week plan in `content/course.mjs`, the same shape as Go Playbook: Days 1–5 teach, Day 6 is
  a build day (a feature built alone from a brief, then one way to build it), Day 7 is the checkpoint
  (broken versions of the app to fix and explain). Do not add, drop or reorder weeks, days or topics
  without asking the author first.
- The reader is a PHP / Laravel developer who has never written Vue. Weeks 1–5 are Vue alone, with no
  Laravel in them: Laravel and Inertia appear only in Week 6. “Coming from PHP” compares with plain PHP,
  not with Blade or other Laravel features.
- The whole course builds one app, a bookings dashboard, as a journey: every day adds a real feature, and
  the concept the feature needs comes with it. No story, no characters, no invented clients or teammates.
- Time budget: 2–3 hours a day including the Vue tutorial and guide pages. A lesson page reads in 15–30 min.
- Same design and build as Go Playbook (sha-hin/go-playbook) and Rust Playbook. The courses are
  independent: never assume the reader knows Go or Rust.
- The structure may change (for example days becoming pages called “Lesson”). Write so that change is
  cheap: refer to earlier material by topic with a link (`[the bookings list](L#04)`), not as “Day 4” or
  “yesterday”, except in the `next` line and in short “tomorrow” remarks.

## One small concept at a time
- Each numbered section teaches one idea. Never introduce two new ideas in the same example. If an example
  needs something not taught yet, teach it first in its own section, or use it in its simplest form with
  one sentence that says where it is taught (as Day 2 does with `@click`).
- Direct explanation, then the code, then the result. No quiz-style back-and-forth.
- Every lesson has “Coming from PHP”: the same idea in PHP, and the honest difference.
- TypeScript features are introduced on the day a lesson needs them, never in a block of their own.

## The app and its code
- The app starts from the create-vue 3.24.0 scaffold in `build/fixtures/scaffold`
  (`--ts --eslint --prettier --bare`). A block with `project: true` is a **complete** file of the app at
  `path`; reading the lessons in order, each one replaces that file. Never show part of an app file: the
  site shows every changed file whole, with its changes marked against its last version.
- `broken: 'types'` (vue-tsc must fail, `expect` a TS code such as `'TS2339'`) or `broken: 'lint'`
  (ESLint must fail, `expect` a rule such as `'vue/require-v-for-key'`). A broken file does not change the
  app, unless `keep: true` (a change in one file that the next block fixes in another).
- `demo: true` or `{ height, caption, wrong }` builds the app at that point and runs it in the page.
  `wrong: true` marks a demo that shows a bug on purpose; the caption says what to try.
- Once the app has tests, `vitest run` must pass for every block; `test: true` records its report, and
  `broken: 'test'` (with `expect`, a test's name) must type-check and lint but fail a test.
- From Week 5 the app has a server (`server.ts`, `src/entry-server.ts`). `serve: [paths or { path, status,
  show: 'html' | 'head' | 'status' }]` builds it in demo mode, starts it, and records what it sends; anything
  the server logs fails the check, except with `broken: 'server'`, whose log must contain `expect`. Its
  demos are the pages the server renders, saved as files: `demo.paths`, and `demo.open` for the first page.
- `run: 'node <file>'` runs a script in the app and records what it prints.
- `build: true` also records what `npm run build-only` prints (the chunks Vite writes), shown under the block.
- `defer: true` writes a file into the app without checking it on its own, for a module whose callers only
  change in the next block; that block checks everything.
- A practice solution is `aside: true`: checked like the rest, but the app goes on without it.
- On a checkpoint, a broken version has `noDiff: true` (change marks would point at the bug) and its folded
  fix has `against: 'previous'`, so the fix is shown as a change to the broken version.
- Production quality even when small: strict types, return types on functions, every failure handled or
  reported (a feature that degrades logs why), accessible markup (labels, `type="button"`, real elements).
- Week 6 builds a second app, the Laravel Vue starter kit as `laravel new bookings --vue --pest
  --database=sqlite --npm --no-boost` wrote it (`build/fixtures/laravel`, its git-tracked files). A lesson
  with `app: 'laravel'` adds to it; `node build/check-laravel.mjs` checks it as `composer ci:check` does
  (`npm run build`, `npm run check`, `npm run types:check`, Pint, PHPStan, Pest), each report under its
  own label. `broken` names the tool that must fail (`'types'`, `'lint'`, `'pint'`, `'phpstan'`, `'test'`).
  `run: 'php artisan …'` records a command; `serve: [{ path, inertia, show, only, component, trim, pick,
  method, body, status }]` starts `php artisan serve` on a freshly seeded database and records the
  answers as curl would show them, signed in with `serveAs`. The kit’s style: 4 spaces and semicolons.
- Every report on the site is the tool’s real output, recorded by `build/check.mjs`; never write vue-tsc or
  ESLint output by hand. Terminal output from setup commands (`output:`) must be copied from a real run.
- Facts about tools (versions, APIs, tutorial steps, guide pages) are checked against the real thing
  before they are written. Pinned: Node.js 26, create-vue 3.24.0, and the scaffold’s locked dependencies
  (Vue 3.5.47, Vite 8.4.2, TypeScript 6.0.3, vue-tsc 3.4.1).

## Tone
- Short sentences, plain words, no filler, no motivational wrap-ups.

## Commands
```bash
node build/fmt.mjs     # Prettier on every block it can rewrite in place
node build/check.mjs   # type-check, lint, format-check and build every version of the app; records the results
node build/check-laravel.mjs   # the same for the Week 6 Laravel app
node build/build.mjs   # regenerates the pages, sitemap and 404 from the recorded results
```
