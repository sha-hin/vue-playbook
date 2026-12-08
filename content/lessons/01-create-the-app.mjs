// Week 1 · Day 1 · Create the app: create-vue, the files it writes, a first component, interpolation,
// type-checked templates, scoped and global styles.

export default {
  description: 'Day 1 of Vue for Laravel developers: scaffold a Vue 3 + TypeScript app with create-vue, learn what every file does, write the first screen, and see vue-tsc check your templates.',
  practiceTime: '30–45 min',
  goal: 'An empty folder becomes the bookings app: a Vite project with TypeScript, ESLint and Prettier, and a first screen with the app’s name and today’s arrivals and departures.',
  intro: [
    'Everything in this course happens in one app, a bookings dashboard. Today it is born: one command creates the project, and by the end of the page it has its first screen, styles, and a type checker that reads your HTML as carefully as your code.',
  ],
  sections: [
    {
      title: 'Create the project',
      blocks: [
        {
          title: '1. One command',
          text: ['**create-vue** is the official project generator. Run it where you keep your projects:'],
          path: 'terminal',
          lang: 'shell',
          fragment: true,
          code: 'npm create vue@latest bookings -- --ts --eslint --prettier --bare',
          output: String.raw`Scaffolding project in /home/you/projects/bookings...

Done. Now run:

   cd bookings
   npm install
   npm run format
   npm run dev`,
          outputLabel: 'Output (the end of it)',
          after: [
            'Without flags it asks its questions one by one; the flags answer them up front. Everything after the lone `--` goes to create-vue rather than to npm.',
          ],
        },
        {
          table: [
            ['Flag', 'What it adds'],
            ['`--ts`', 'TypeScript, and **vue-tsc**, the type checker that also reads `.vue` files.'],
            ['`--eslint`', 'ESLint with the official Vue rules, plus **oxlint**, a fast linter that runs first.'],
            ['`--prettier`', 'Prettier, the formatter, so nobody argues about code style.'],
            ['`--bare`', 'No example components to delete: a single empty page.'],
          ],
          after: [
            'The router, Pinia, Vitest and the rest are flags too. This course adds each one with `npm install` on the day the app needs it, so you see exactly what it brings.',
          ],
        },
        {
          title: '2. Install and start',
          path: 'terminal',
          lang: 'shell',
          fragment: true,
          code: 'cd bookings\nnpm install\nnpm run dev',
          output: String.raw`> bookings@0.0.0 dev
> vite

  VITE v8.4.2  ready in 523 ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: use --host to expose
  ➜  Vue DevTools: Open http://localhost:5173/__devtools__/ as a separate window
  ➜  Vue DevTools: Press Alt(⌥)+Shift(⇧)+D in App to toggle the Vue DevTools`,
          outputLabel: 'The last command prints',
          outputLang: 'vite',
          after: [
            '`npm install` reads `package.json`, downloads everything into `node_modules/` and writes `package-lock.json`. `npm run dev` starts **Vite**, the dev server. Leave it running: every time you save a file, the page in the browser updates by itself, usually without losing what is on screen.',
            'Open [http://localhost:5173](http://localhost:5173). The page you see comes from one file:',
          ],
        },
        {
          path: 'src/App.vue',
          project: true,
          code: String.raw`<script setup lang="ts"></script>

<template>
  <h1>You did it!</h1>
  <p>
    Visit <a href="https://vuejs.org/" target="_blank" rel="noopener">vuejs.org</a> to read the
    documentation
  </p>
</template>

<style scoped></style>`,
          demo: { height: 150 },
        },
      ],
    },
    {
      title: 'What each file does',
      blocks: [
        {
          path: 'bookings/',
          lang: 'tree',
          fragment: true,
          code: String.raw`bookings/
├── .vscode/            (editor settings and recommended extensions)
├── public/
│   └── favicon.ico     (copied as it is into the build)
├── src/
│   ├── App.vue         (the root component: the whole page, for now)
│   └── main.ts         (starts the app)
├── index.html          (the one HTML page)
├── package.json        (dependencies and scripts)
├── vite.config.ts      (the dev server and the build)
├── tsconfig.json       (TypeScript: points to the two files below)
├── tsconfig.app.json   (TypeScript for src/)
├── tsconfig.node.json  (TypeScript for config files)
├── env.d.ts            (types for Vite features, like importing a .css file)
├── eslint.config.ts    (lint rules)
├── .oxlintrc.json      (oxlint rules)
├── .prettierrc.json    (format settings)
├── .editorconfig
├── .gitattributes
├── .gitignore
└── README.md`,
        },
        {
          table: [
            ['File', 'Its job', 'In a PHP project'],
            ['`index.html`', 'The only HTML page. It holds an empty `<div id="app">` and loads `src/main.ts`.', 'The layout every request renders'],
            ['`src/main.ts`', 'Creates the Vue app and puts it inside `#app`.', '`public/index.php`, the front controller'],
            ['`src/App.vue`', 'The root component. Everything on the page is inside it.', 'A view'],
            ['`package.json`', 'Dependencies, and scripts: `dev`, `build`, `type-check`, `lint`, `format`.', '`composer.json`'],
            ['`vite.config.ts`', 'Plugins: Vue, Vue DevTools, and the `@/` shortcut for `src/`.', 'A config file'],
            ['`tsconfig*.json`', 'How strict TypeScript is, and which files it checks.', '`phpstan.neon`'],
          ],
          after: [
            'There is no server-side code. `npm run build` turns all of this into plain HTML, CSS and JavaScript files that any web server can serve.',
          ],
        },
      ],
    },
    {
      title: 'The page and the entry point',
      blocks: [
        {
          title: '3. index.html',
          text: ['The page every visitor loads. Two things are worth changing today: the language of the page, which screen readers and translators use, and the title in the browser tab.'],
          path: 'index.html',
          project: true,
          code: String.raw`<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8">
    <link rel="icon" href="/favicon.ico">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Bookings</title>
  </head>
  <body>
    <div id="app"></div>
    <script type="module" src="/src/main.ts"></script>
  </body>
</html>`,
          noFormat: true,
          after: [
            'The `<script type="module">` points straight at a TypeScript file. In development Vite compiles it on the fly; `npm run build` replaces that line with the built JavaScript file.',
          ],
        },
        {
          title: '4. main.ts',
          path: 'src/main.ts',
          project: true,
          code: String.raw`import { createApp } from 'vue'
import App from './App.vue'

createApp(App).mount('#app')`,
          after: [
            '`createApp(App)` makes an application with `App` as its root component, and `.mount(\'#app\')` renders it into the `<div id="app">` of the page. Everything Vue does from now on happens inside that div.',
          ],
        },
      ],
    },
    {
      title: 'A single-file component',
      text: ['A `.vue` file is a **single-file component**: one piece of the screen, with its markup, its code and its styles together. It has up to three blocks.'],
      blocks: [
        {
          table: [
            ['Block', 'Holds'],
            ['`<script setup lang="ts">`', 'TypeScript that runs once for each copy of the component. Everything declared at its top level can be used in the template.'],
            ['`<template>`', 'The HTML the component renders, with Vue’s additions.'],
            ['`<style scoped>`', 'CSS that only applies to this component.'],
          ],
        },
        {
          title: '5. The first screen',
          text: ['Replace the welcome text with the app’s header. A template is plain HTML to start with:'],
          path: 'src/App.vue',
          project: true,
          code: String.raw`<script setup lang="ts"></script>

<template>
  <header>
    <h1>Bookings</h1>
    <p>3 arrivals and 2 departures today</p>
  </header>
</template>`,
          demo: { height: 150 },
          after: [
            'An empty `<script setup>` is fine; the next step fills it. The `<style>` block is gone: a block you do not need can be left out.',
          ],
        },
      ],
    },
    {
      title: 'Data in the template',
      blocks: [
        {
          title: '6. {{ }} prints a value',
          text: ['Values come from `<script setup>`. Inside the template, double curly braces print one:'],
          path: 'src/App.vue',
          project: true,
          code: String.raw`<script setup lang="ts">
const appName = 'Bookings'
const arrivalsToday = 3
const departuresToday = 2
</script>

<template>
  <header>
    <h1>{{ appName }}</h1>
    <p>{{ arrivalsToday }} arrivals and {{ departuresToday }} departures today</p>
  </header>
</template>`,
          demo: { height: 150 },
          after: [
            'What goes between the braces is one JavaScript **expression**: a name, a calculation such as `{{ arrivalsToday + departuresToday }}`, a function call. Statements like `if` or a `const` are not allowed there; Vue has its own tools for those, starting with [the bookings list](L#04).',
            'Vue escapes what it prints, as `htmlspecialchars()` does in PHP. A guest called `<b>Sam</b>` shows up as those characters, never as bold text, so data cannot inject HTML into the page.',
          ],
        },
      ],
    },
    {
      title: 'The template is type-checked',
      blocks: [
        {
          title: '7. A typo in the template',
          text: ['Misspell a name in the template and the browser shows an empty spot. vue-tsc catches it before that:'],
          path: 'src/App.vue',
          project: true,
          broken: 'types',
          expect: 'TS2339',
          code: String.raw`<script setup lang="ts">
const appName = 'Bookings'
const arrivalsToday = 3
const departuresToday = 2
</script>

<template>
  <header>
    <h1>{{ appName }}</h1>
    <p>{{ arivalsToday }} arrivals and {{ departuresToday }} departures today</p>
  </header>
</template>`,
          after: [
            'Read the first line: the file, the line (10) and the column (11), then the error. `TS2339` is TypeScript’s code for “this property does not exist”. The long type after it is the component’s own type; the part that matters is the name in quotes.',
            'ESLint sees the same mistake from the other side: `arrivalsToday` is now never used. Two tools, one typo, and neither needed a browser to find it.',
            '`npm run type-check` runs the same command, and `npm run build` runs it before every build. Your editor shows the same error while you type, with a red line under the name.',
          ],
        },
        {
          title: '8. Types on values',
          text: ['TypeScript works out each type from its value; hover `arrivalsToday` in your editor to see it. For a `const` the type is the exact value, `3`, because a `const` never changes. You can also write the type yourself, after the name, and then TypeScript holds the value to it:'],
          path: 'src/App.vue',
          project: true,
          broken: 'types',
          expect: 'TS2322',
          code: String.raw`<script setup lang="ts">
const appName = 'Bookings'
const arrivalsToday: number = 'three'
const departuresToday = 2
</script>

<template>
  <header>
    <h1>{{ appName }}</h1>
    <p>{{ arrivalsToday }} arrivals and {{ departuresToday }} departures today</p>
  </header>
</template>`,
          after: [
            'Most of the time you let TypeScript infer the type, as in step 6. You write it where the value alone does not say enough; tomorrow’s lesson has the first case.',
          ],
        },
      ],
    },
    {
      title: 'Styles: global and scoped',
      blocks: [
        {
          title: '9. A global stylesheet',
          text: ['Colours, fonts and the page width belong to the whole app. Put them in one CSS file:'],
          path: 'src/assets/main.css',
          project: true,
          code: String.raw`:root {
  --ink: #1d2733;
  --muted: #5d6b7a;
  --line: #d9e0e7;
  --paper: #f5f7f9;
  --card: #ffffff;
  --accent: #1f7a55;
  color: var(--ink);
  background: var(--paper);
  font-family: system-ui, sans-serif;
  line-height: 1.5;
}

body {
  margin: 0;
}

#app {
  max-width: 760px;
  margin: 0 auto;
  padding: 24px 16px;
}`,
        },
        {
          text: ['Import it once, first thing in `main.ts`. Vite turns a CSS import into a stylesheet on the page; `env.d.ts` is what tells TypeScript that importing a `.css` file is allowed.'],
          path: 'src/main.ts',
          project: true,
          code: String.raw`import './assets/main.css'

import { createApp } from 'vue'
import App from './App.vue'

createApp(App).mount('#app')`,
        },
        {
          title: '10. Scoped styles',
          text: ['Styles for the header belong to the component that draws it:'],
          path: 'src/App.vue',
          project: true,
          code: String.raw`<script setup lang="ts">
const appName = 'Bookings'
const arrivalsToday = 3
const departuresToday = 2
</script>

<template>
  <header>
    <h1>{{ appName }}</h1>
    <p>{{ arrivalsToday }} arrivals and {{ departuresToday }} departures today</p>
  </header>
</template>

<style scoped>
header {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  border-bottom: 1px solid var(--line);
  margin-bottom: 16px;
}

h1 {
  margin: 0 0 8px;
  font-size: 28px;
}

p {
  margin: 0;
  color: var(--muted);
}
</style>`,
          demo: { height: 150 },
          after: [
            '`scoped` means these rules only reach this component’s own elements: Vue gives them an attribute such as `data-v-…` with a code unique to the file, and adds it to every selector. A `p` in another component keeps its own style, even though this file says `p`. The custom properties (`var(--line)`) come from `main.css`: scoped styles can still read the global ones.',
          ],
        },
      ],
    },
    {
      title: 'Lint, format, build',
      blocks: [
        {
          table: [
            ['Command', 'What it does'],
            ['`npm run dev`', 'The dev server, with instant updates.'],
            ['`npm run type-check`', 'vue-tsc over every `.ts` and `.vue` file.'],
            ['`npm run lint`', 'oxlint, then ESLint. It fixes what it safely can.'],
            ['`npm run format`', 'Prettier over `src/`.'],
            ['`npm run build`', 'Type-check and build into `dist/`, in parallel.'],
          ],
          after: [
            'Every file on this site passes all of them: each version of the app was type-checked, linted and formatted exactly like this before the page was built.',
          ],
        },
      ],
    },
  ],
  php: {
    text: [
      'A `.vue` file looks like a PHP view with its logic on top, and it plays a similar part: values from code, printed into HTML. The difference is where and when it runs.',
    ],
    blocks: [
      {
        path: 'header.php',
        lang: 'php',
        fragment: true,
        code: String.raw`<header>
    <h1><?= htmlspecialchars($appName) ?></h1>
    <p><?= $arrivalsToday ?> arrivals and <?= $departuresToday ?> departures today</p>
</header>`,
        after: [
          'PHP runs on the server, once per request, and sends finished HTML. A Vue component runs in the browser and stays alive: when its data changes, it renders again by itself, without a new request. That is what the next four days are about.',
        ],
      },
    ],
  },
  practice: {
    summary: 'The Vue tutorial, steps 1–2, and one exercise',
    text: [
      'In [the Vue tutorial](https://vuejs.org/tutorial/), with Composition and SFC selected, do steps 1 and 2 (Getting Started, Declarative Rendering). Then read [Template Syntax](https://vuejs.org/guide/essentials/template-syntax) in the guide, up to “Attribute Bindings”.',
      '**Exercise.** Show today’s date in the header, before the arrivals, as in “Tuesday 8 December · 3 arrivals and 2 departures today”. Hint: `toLocaleDateString` with `{ weekday: \'long\', day: \'numeric\', month: \'long\' }`.',
    ],
    blocks: [
      {
        solution: true,
        path: 'src/App.vue',
        project: true,
        aside: true,
        code: String.raw`<script setup lang="ts">
const appName = 'Bookings'
const arrivalsToday = 3
const departuresToday = 2
const today = new Date().toLocaleDateString('en-GB', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
})
</script>

<template>
  <header>
    <h1>{{ appName }}</h1>
    <p>{{ today }} · {{ arrivalsToday }} arrivals and {{ departuresToday }} departures today</p>
  </header>
</template>

<style scoped>
header {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  border-bottom: 1px solid var(--line);
  margin-bottom: 16px;
}

h1 {
  margin: 0 0 8px;
  font-size: 28px;
}

p {
  margin: 0;
  color: var(--muted);
}
</style>`,
        after: [
          '`today` is worked out once, when the component is created: it is a fixed value, like the others. Keeping it current past midnight needs reactivity, which is tomorrow.',
        ],
      },
    ],
  },
  next: 'Tomorrow: the page reacts. A counter that changes when you click, and why a plain variable cannot do that.',
};
