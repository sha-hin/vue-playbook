# Vue Playbook: Vue in 6 weeks, for Laravel developers

**Live course:** https://sha-hin.dev/vue-playbook/

A free, day-by-day Vue 3 + TypeScript course for PHP and Laravel developers. You build one app from an
empty project to production, a bookings dashboard that grows a feature a day, and in the last week you
move the same app onto Laravel with Inertia.

- 6 weeks, 7 days each, 2 to 3 hours a day
- Days 1–5 teach one small concept at a time, Day 6 builds a feature alone, Day 7 is the checkpoint
- Weeks 1–5 are Vue alone: components, reactivity, routing, Pinia, forms, tests, server-side rendering
- Week 6: the app on Laravel with Inertia v3
- Every file of the app is shown whole, with what changed since its last version marked
- Every version of the app on the site is type-checked with vue-tsc, linted with ESLint and oxlint and
  formatted with Prettier, every error on the site is what those tools really printed, and every
  “try it” frame is the app built from the code above it

By [Mohamed Shahin](https://sha-hin.dev).

## The plan

| Week | The app ends the week with |
| --- | --- |
| 1 | a bookings list with search and filters |
| 2 | the list split into typed components and composables |
| 3 | pages, sign-in and forms against an API |
| 4 | a tested, deployed app |
| 5 | public pages rendered on the server |
| 6 | the app on Laravel with Inertia |

## Editing the course

- The plan (weeks, days, which are published): [`content/course.mjs`](content/course.mjs)
- Each day's text and code: [`content/lessons/<slug>.mjs`](content/lessons)
- The rules each day ends with: [`content/remember.mjs`](content/remember.mjs)
- How lessons are written: [`CLAUDE.md`](CLAUDE.md)

```bash
node build/check.mjs   # first run: installs the scaffold's locked dependencies
node build/fmt.mjs     # Prettier on the lesson code, in place
node build/check.mjs   # checks every version of the app, records the reports, builds the demos
node build/check-laravel.mjs   # the same for Week 6's Laravel app (needs PHP 8.3+ and Composer)
node build/build.mjs   # regenerates the pages, sitemap and 404
```

`check.mjs` writes the app out at every code block, starting from the create-vue scaffold in
[`build/fixtures/scaffold`](build/fixtures/scaffold), and fails if a normal block does not pass
Prettier, oxlint, ESLint and vue-tsc; if a block marked `broken` passes, or fails with a different
error; or if a demo does not build cleanly. `build.mjs` refuses to build a page whose code has no
recorded result.

Week 6 builds a second app from the Laravel Vue starter kit in
[`build/fixtures/laravel`](build/fixtures/laravel). `check-laravel.mjs` runs on it what the kit's
`composer ci:check` runs: the build, `vp check`, vue-tsc, Pint, PHPStan and Pest, and records what
`php artisan serve` answers where a lesson shows it.

Requires Node.js 26.

## License

MIT
