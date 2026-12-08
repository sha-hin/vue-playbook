// Week 5 · Day 1 · Public pages rendered on the server: client-side rendering, server-side rendering and
// static generation, and a first page rendered to a string with createSSRApp and renderToString.

import { edit } from '../app/week1.mjs';
import { pretty } from '../app/pretty.mjs';

// ´ stands for a backtick inside String.raw.
const js = (s, ...v) => String.raw(s, ...v).replaceAll('´', '`');

const SCAFFOLD_TSCONFIG_NODE = String.raw`// TSConfig for modules that run in Node.js environment via either transpilation or type-stripping.
{
  "extends": "@tsconfig/node24/tsconfig.json",
  "include": [
    "vite.config.*",
    "vitest.config.*",
    "cypress.config.*",
    "playwright.config.*",
    "eslint.config.*"
  ],
  "compilerOptions": {
    // Most tools use transpilation instead of Node.js's native type-stripping.
    // Bundler mode provides a smoother developer experience.
    "module": "preserve",
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,

    // Include Node.js types and avoid accidentally including other ´@types/*´ packages.
    "types": ["node"],

    // Disable emitting output during ´vue-tsc --build´, which is used for type-checking only.
    "noEmit": true,

    // ´vue-tsc --build´ produces a .tsbuildinfo file for incremental type-checking.
    // Specified here to keep it out of the root directory.
    "tsBuildInfoFile": "./node_modules/.tmp/tsconfig.node.tsbuildinfo"
  }
}`.replaceAll('´', '`');

const TSCONFIG_NODE = edit(SCAFFOLD_TSCONFIG_NODE, ['    "eslint.config.*"\n', '    "eslint.config.*",\n    "scripts/**/*"\n']);

const script = (hooks) => pretty(js`import { createSSRApp, defineComponent${hooks ? ', onMounted' : ''} } from 'vue'
import type { PropType } from 'vue'
import { renderToString } from 'vue/server-renderer'

interface Room {
  slug: string
  name: string
  sleeps: number
}

const rooms: Room[] = [
  { slug: 'garden-1', name: 'Garden 1', sleeps: 2 },
  { slug: 'sea-view-1', name: 'Sea View 1', sleeps: 3 },
  { slug: 'loft', name: 'Loft', sleeps: 4 },
]

// A component with its template as a string: this script has no build step to compile a .vue file, and
// the full 'vue' package that Node.js loads can compile it when it runs.
const RoomList = defineComponent({
  props: {
    rooms: { type: Array as PropType<Room[]>, required: true },
  },${hooks ? `
  setup() {
    console.log('setup runs on the server')
    onMounted(() => {
      console.log('mounted never runs on the server')
    })
  },` : ''}
  template: ´
    <h1>Our rooms</h1>
    <ul>
      <li v-for="room in rooms" :key="room.slug">{{ room.name }}, sleeps {{ room.sleeps }}</li>
    </ul>´,
})

const app = createSSRApp(RoomList, { rooms })
console.log(await renderToString(app))`, 'ts');

const SCRIPT = await script(false);
const SCRIPT_HOOKS = await script(true);

export const DAY29 = { tsconfigNode: TSCONFIG_NODE };

export default {
  description: 'Day 29 of Vue for Laravel developers: public pages rendered on the server. Client-side rendering, server-side rendering and static generation, and a first page rendered with createSSRApp and renderToString.',
  practiceTime: '30–45 min',
  goal: 'You know what the browser receives from the app today, why public pages need more, and you have rendered a Vue component to HTML in Node.js.',
  intro: [
    'Everything so far is for staff, behind a sign-in. This week the hotel gets public pages: its rooms, for guests to find in a search engine and to share in a message. Those pages have a need the dashboard never had: their content must be in the HTML the server sends, not drawn later by JavaScript. Today is about why, and about the first step: Vue drawing a page as a string, on a server.',
  ],
  sections: [
    {
      title: 'Three ways to make a page',
      blocks: [
        {
          title: '1. What the browser gets now',
          text: [
            'This is every page of the app, as the server sends it: the same `index.html`, with an empty `<div id="app">`. The browser downloads the JavaScript, runs it, asks the API, and only then draws the page. That is **client-side rendering** (CSR).',
          ],
          path: 'index.html',
          lang: 'html',
          fragment: true,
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
          after: [
            'For staff that is fine: they sign in once and stay all day. A guest’s first visit is different. Until the JavaScript has run, a phone on a slow network shows nothing, and the link preview in a chat app and many crawlers show nothing at all, because they read the HTML and do not run the JavaScript.',
          ],
        },
        {
          title: '2. CSR, SSR and SSG',
          table: [
            ['', 'The HTML is made', 'Fits'],
            ['Client-side rendering (CSR)', 'In the browser, after the JavaScript has loaded', 'Pages behind a sign-in: the dashboard'],
            ['Server-side rendering (SSR)', 'On the server, for each request, then the browser takes over', 'Public pages with data that changes: rooms, prices, availability'],
            ['Static generation (SSG)', 'Once, when the app is built, into plain files', 'Public pages that change with each deploy, not each hour: an about page'],
          ],
          after: [
            'With SSR and SSG, the browser shows the page as soon as the HTML arrives. Then the JavaScript loads and Vue **hydrates** the page: it builds its components over the HTML that is already there, instead of drawing it again, and from then on the page works like any other. Hydration is the subject of a lesson of its own this week.',
            'The plan for the week: the public pages are rendered on the server, and the staff area stays as it is, drawn in the browser.',
          ],
        },
      ],
    },
    {
      title: 'Vue on a server',
      blocks: [
        {
          title: '3. A place for Node.js scripts',
          text: [
            'Node.js 26 runs TypeScript files directly: it removes the types and runs what is left. A script in a `scripts/` folder is type-checked and linted like the rest of the app once the Node.js config includes it:',
          ],
          path: 'tsconfig.node.json',
          project: true,
          lang: 'json',
          defer: true,
          code: TSCONFIG_NODE,
        },
        {
          title: '4. createSSRApp and renderToString',
          text: [
            '`createSSRApp` makes an app as `createApp` does, but one meant to be rendered on a server and hydrated in a browser. `renderToString` from `vue/server-renderer` runs it once and returns the HTML it makes, with no browser and no DOM:',
          ],
          path: 'scripts/render-rooms.ts',
          project: true,
          noFormat: true,
          run: 'node scripts/render-rooms.ts',
          code: SCRIPT,
          after: [
            '`PropType<Room[]>` gives the `rooms` prop its type in this object syntax; `<script setup>` does the same with `defineProps<…>()`.',
            'The output is the HTML a server would send, with something extra: `<!--[-->` and `<!--]-->` mark where a fragment, a group of nodes with no single parent, begins and ends. Hydration reads them to match the HTML to the components.',
          ],
        },
        {
          title: '5. What runs on the server',
          text: [
            'On the server a component runs its setup and renders, once. It is never mounted: there is no page to mount it in, and nothing changes afterwards, so `onMounted` and `onUnmounted` do not run, and changing a ref after the render changes nothing.',
          ],
          path: 'scripts/render-rooms.ts',
          project: true,
          noFormat: true,
          run: 'node scripts/render-rooms.ts',
          code: SCRIPT_HOOKS,
          after: [
            'That is the rule for code written for both sides: anything that needs the browser, such as `window`, `document`, `localStorage` or a timer, goes in `onMounted`, which only the browser runs. The app’s own code breaks that rule in a few places, as the next lesson will show.',
          ],
        },
      ],
    },
  ],
  php: {
    text: ['Server-side rendering is what PHP has always done:'],
    blocks: [
      {
        path: 'rooms.php',
        lang: 'php',
        fragment: true,
        code: String.raw`<h1>Our rooms</h1>
<ul>
    <?php foreach ($rooms as $room): ?>
        <li><?= htmlspecialchars($room['name']) ?>, sleeps <?= $room['sleeps'] ?></li>
    <?php endforeach ?>
</ul>`,
        after: [
          'The same HTML, made the same way. The difference comes after it is sent. A PHP page is done once the browser has it; to change anything it asks the server for a new page. A Vue page rendered on the server becomes an app in the browser, with the same components running again there. One component, two places it runs, and that is where the care of this week goes.',
        ],
      },
    ],
  },
  practice: {
    summary: 'One guide page and one exercise',
    text: [
      'Read [Server-Side Rendering (SSR)](https://vuejs.org/guide/scaling-up/ssr), up to “Rendering an App”, in the Vue guide.',
      '**Exercise.** Render one room as its own page: a component that takes a single room and shows its name in an `<h1>` and how many it sleeps in a paragraph. Render it for the Loft.',
    ],
    blocks: [
      {
        solution: true,
        path: 'scripts/render-room.ts',
        project: true,
        aside: true,
        noFormat: true,
        run: 'node scripts/render-room.ts',
        code: await pretty(js`import { createSSRApp, defineComponent } from 'vue'
import type { PropType } from 'vue'
import { renderToString } from 'vue/server-renderer'

interface Room {
  slug: string
  name: string
  sleeps: number
}

const RoomPage = defineComponent({
  props: {
    room: { type: Object as PropType<Room>, required: true },
  },
  template: ´
    <h1>{{ room.name }}</h1>
    <p>Sleeps {{ room.sleeps }}.</p>´,
})

const loft: Room = { slug: 'loft', name: 'Loft', sleeps: 4 }
console.log(await renderToString(createSSRApp(RoomPage, { room: loft })))`, 'ts'),
      },
    ],
  },
  next: 'Tomorrow: the app itself rendered on the server, with Vite, in development and in production.',
};
