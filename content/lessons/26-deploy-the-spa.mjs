// Week 4 · Day 5 · Deploy the SPA: environment variables and modes, a config module that checks them,
// the production build without the mock API, the server's fallback to index.html, and a reload after a
// new deploy.

import { edit } from '../app/week1.mjs';
import { pretty } from '../app/pretty.mjs';
import { DAY17 } from './17-layout-and-protected-area.mjs';
import { DAY19 } from './19-booking-form.mjs';
import { DAY22 } from './22-no-silent-failures.mjs';

// ´ stands for a backtick and §{ for ${ inside String.raw (see build/fmt.mjs).
const js = (s, ...v) => String.raw(s, ...v).replaceAll('´', '`').replaceAll('§{', '${');

const ENV = String.raw`# Every mode: where the API is, a path on this site or an https:// address.
VITE_API_URL=/api

# The mock API runs in the browser while this is true. Week 6 turns it off, for a real server.
VITE_MOCK_API=true`;

const ENV_PRODUCTION = String.raw`# npm run build: the real API, at VITE_API_URL, and no mock.
VITE_MOCK_API=false`;

const ENV_DEMO = String.raw`# npm run build-only -- --mode demo: a build that answers with the mock API, to show the app without a
# server. The demos on this site are built this way.
VITE_MOCK_API=true`;

const ENV_DTS = String.raw`/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Where the API is: a path on this site, such as /api, or an https:// address. */
  readonly VITE_API_URL?: string
  /** "true" to answer /api requests in the browser with the mock API (src/mocks). */
  readonly VITE_MOCK_API?: string
}`;

const CONFIG = await pretty(js`// What the build was given in its .env files, checked once, when the app starts. A missing or broken
// value stops the app at once, with a message in the console, instead of failing on the first request.

function readApiUrl(): string {
  const value = import.meta.env.VITE_API_URL
  if (value === undefined || !/^(\/|https:\/\/)/.test(value)) {
    throw new Error(
      ´VITE_API_URL must be a path such as /api or an https:// address, not §{JSON.stringify(value)}.´,
    )
  }
  return value.replace(/\/$/, '')
}

/** Where the API is, without a trailing slash. */
export const API_URL = readApiUrl()`, 'ts');

const API = await pretty(edit(DAY19.api,
  ["const API_BASE = '/api'\n", ''],
  ['/** An answer from the API that is not a success', "import { API_URL } from './config'\n\n/** An answer from the API that is not a success"],
  ['fetch(API_BASE + path,', 'fetch(API_URL + path,'],
), 'ts');

const ERRORS = await pretty(edit(DAY22.errors,
  ['export interface ErrorReport {', "import { API_URL } from './config'\n\nexport interface ErrorReport {"],
  ["  fetch('/api/errors', {", '  fetch(`${API_URL}/errors`, {'],
), 'ts');

const MAIN = edit(DAY22.main,
  ["app.use(router)\napp.mount('#app')", js`// After a new deploy, a tab opened before it asks for page files that are gone, and Vite reports
// vite:preloadError. Reloading gets the new version. At most once a minute: a file missing for any
// other reason must not reload the page forever, and then the error goes on to the handlers above.
const RELOADED_AT = 'bookings.reloaded-at'

function reloadForNewVersion(): boolean {
  try {
    if (Date.now() - Number(sessionStorage.getItem(RELOADED_AT)) < 60_000) {
      return false
    }
    sessionStorage.setItem(RELOADED_AT, String(Date.now()))
  } catch (error) {
    console.error('Cannot remember a reload, so the page is not reloaded:', error)
    return false
  }
  window.location.reload()
  return true
}

window.addEventListener('vite:preloadError', (event) => {
  if (reloadForNewVersion()) {
    event.preventDefault()
  }
})

app.use(router)
app.mount('#app')`],
);

const HEADER_MODE = await pretty(edit(DAY17.header,
  ["import ThemeToggle from './ThemeToggle.vue'\n", "import ThemeToggle from './ThemeToggle.vue'\n\n// The mode the app was built in. Anything but production is marked, so nobody takes a demo for the\n// real app.\nconst mode = import.meta.env.MODE\n"],
  ['    <h1><RouterLink :to="{ name: \'bookings\' }">Bookings</RouterLink></h1>\n', '    <h1><RouterLink :to="{ name: \'bookings\' }">Bookings</RouterLink></h1>\n    <span v-if="mode !== \'production\'" class="mode">{{ mode }}</span>\n'],
  ['h1 a {\n  color: inherit;\n  text-decoration: none;\n}', 'h1 a {\n  color: inherit;\n  text-decoration: none;\n}\n\n.mode {\n  padding: 2px 8px;\n  border-radius: 999px;\n  background: #fff4dc;\n  color: #8a5a00;\n  font-size: 13px;\n  text-transform: capitalize;\n}'],
), 'vue');

export const DAY26 = { main: MAIN, api: API, errors: ERRORS, config: CONFIG, env: ENV, envDts: ENV_DTS };

export default {
  description: 'Day 26 of Vue for Laravel developers: deploy the SPA. Environment variables and modes, a config module that checks them, the production build, the server’s fallback to index.html, and a reload after a deploy.',
  practiceTime: '45–60 min',
  goal: 'The app builds for production without the mock API, refuses to start with a broken setting, can be served by any static host, and recovers when a new version is deployed under an open tab.',
  intro: [
    'The app has only ever run on your computer, with `npm run dev`. Today it is built for a server: one folder of plain files that any web server can send. Three things change on the way: the settings that differ between your computer and the server, the server’s own setup, and what happens to people who have the app open when a new version goes up.',
  ],
  sections: [
    {
      title: 'Settings for each build',
      blocks: [
        {
          title: '1. Modes and .env files',
          text: [
            'Vite reads settings from `.env` files when it starts. `.env` is read in every **mode**; `.env.production` only in the `production` mode, which `npm run build` uses; `.env.demo` only with `--mode demo`. A value in the mode’s file wins over `.env`. Only names starting with `VITE_` reach the app, as `import.meta.env.VITE_…`.',
          ],
          path: '.env',
          project: true,
          lang: 'env',
          defer: true,
          code: ENV,
        },
        {
          path: '.env.production',
          project: true,
          lang: 'env',
          defer: true,
          code: ENV_PRODUCTION,
        },
        {
          path: '.env.demo',
          project: true,
          lang: 'env',
          defer: true,
          code: ENV_DEMO,
          after: [
            'These values are written into the JavaScript at build time, where anyone can read them. A `.env` file of a Vite app never holds a secret: no API key, no password. Those stay on the server.',
          ],
        },
        {
          path: 'env.d.ts',
          project: true,
          defer: true,
          code: ENV_DTS,
        },
        {
          title: '2. One module reads the settings',
          text: [
            'A setting typed wrong, or forgotten on the server, should stop the app at once, not show up as a strange error on the first request. `config.ts` reads and checks it once; the rest of the app imports the checked value:',
          ],
          path: 'src/config.ts',
          project: true,
          noFormat: true,
          defer: true,
          code: CONFIG,
          after: ['`VITE_API_URL` is declared optional in `env.d.ts`, because it can be missing: the check is what makes it a `string`.'],
        },
        {
          path: 'src/api.ts',
          project: true,
          noFormat: true,
          defer: true,
          code: API,
        },
        {
          text: ['The error reports go to the same API:'],
          path: 'src/errors.ts',
          project: true,
          noFormat: true,
          build: true,
          code: ERRORS,
          after: [
            'That is `npm run build-only` in the production mode. `browser-….js`, the 400 kB of the mock API, is gone: in production `import.meta.env.VITE_MOCK_API` is the string `"false"`, so the `import()` in `main.ts` can never run, and Vite leaves it out. `npm run build` does the same after a type check, into `dist/`, and `npm run preview` serves `dist/` on your computer to try it.',
          ],
        },
      ],
    },
    {
      title: 'The server',
      blocks: [
        {
          title: '3. Every path is index.html',
          text: [
            'The build is `index.html`, an `assets/` folder and the files of `public/`. A server that sends files finds `/assets/index-….js`, but `/bookings/1042` is not a file: it is a page that only the router knows. The server must answer every path it has no file for with `index.html`, and let the router read the address. With nginx:',
          ],
          path: 'nginx.conf',
          lang: 'text',
          fragment: true,
          code: String.raw`server {
    root /var/www/bookings/dist;

    # A hash in the name changes whenever the file does: the browser may keep these for a year.
    location /assets/ {
        add_header Cache-Control "public, max-age=31536000, immutable";
    }

    # Any other path: the file if there is one, otherwise index.html. index.html is asked for again on
    # every visit, so a new deploy reaches everyone on their next load.
    location / {
        try_files $uri $uri/ /index.html;
        add_header Cache-Control "no-cache";
    }
}`,
          after: [
            'Static hosts have the same setting under their own name, a fallback or rewrite to `/index.html`. Without it, the app works until someone reloads a page or opens a link to one, and gets the server’s 404.',
            'A host that serves the app from a folder, such as `example.com/bookings/`, needs the build to know it: `npm run build -- --base /bookings/`. The router and the mock API’s worker already read `import.meta.env.BASE_URL`, which is that folder.',
          ],
        },
      ],
    },
    {
      title: 'A new version under an open tab',
      blocks: [
        {
          title: '4. vite:preloadError',
          text: [
            'Each deploy writes new file names, and the old ones are usually deleted. A tab opened before the deploy still runs the old `index-….js`; the next page it opens asks for a file that is gone, and the import fails. Vite fires `vite:preloadError` on `window` when it does. Reloading the page loads the new version:',
          ],
          path: 'src/main.ts',
          project: true,
          noFormat: true,
          code: MAIN,
          demo: { height: 1500, caption: 'This demo is a `--mode demo` build. Sign in with staff@example.com and demo-password: it works as before, with the mock API.' },
          after: [
            '`event.preventDefault()` tells Vite the error was handled. When the page was reloaded less than a minute ago, the reload would not help, so the error goes on, to the [error boundary or the banner](L#22), and is reported.',
          ],
        },
      ],
    },
  ],
  php: {
    text: ['A PHP app reads its settings on the server, when each request runs:'],
    blocks: [
      {
        path: 'config.php',
        lang: 'php',
        fragment: true,
        code: String.raw`$apiKey = getenv('PAYMENT_API_KEY');

if ($apiKey === false) {
    throw new RuntimeException('PAYMENT_API_KEY is not set.');
}`,
        after: [
          'Two differences. A PHP setting can change by restarting the server; a Vite setting is fixed when the app is built, so changing it means building again. And a PHP setting stays on the server, so it can be a secret; a Vite setting is sent to every browser. Deploying is also simpler in one way: the build is plain files, with no PHP, no process to keep running, and any host that serves files will do.',
        ],
      },
    ],
  },
  practice: {
    summary: 'Two guide pages and one exercise',
    text: [
      'Read [Env Variables and Modes](https://vite.dev/guide/env-and-mode) and [Deploying a Static Site](https://vite.dev/guide/static-deploy) in the Vite guide.',
      '**Exercise.** Mark every build that is not the production one: show its mode in the header, so nobody mistakes a demo for the real app.',
    ],
    blocks: [
      {
        solution: true,
        path: 'src/components/AppHeader.vue',
        project: true,
        aside: true,
        noFormat: true,
        code: HEADER_MODE,
        demo: { height: 1500, caption: 'Sign in: the header says Demo. `npm run dev` would say Development; `npm run build` shows nothing.' },
        after: ['`import.meta.env.MODE` is the mode’s name, and like the `VITE_` values it is fixed at build time.'],
      },
    ],
  },
  next: 'Tomorrow is a build day: a report of the whole year, fast, tested, accessible and built for production.',
};
