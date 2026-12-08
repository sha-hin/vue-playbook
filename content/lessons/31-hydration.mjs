// Week 5 · Day 3 · Hydration and browser-only code: what hydration does, mismatch details in demo builds,
// a mismatch made by reading localStorage during setup, the fix that reads it after mounting, and where
// browser-only code goes.

import { readFileSync } from 'node:fs';
import { edit } from '../app/week1.mjs';
import { pretty } from '../app/pretty.mjs';

const read = (name) => readFileSync(new URL(`../app/week5/${name}`, import.meta.url), 'utf8').replace(/\n$/, '');

const VITE_CONFIG = read('vite.config.ts');
const VITEST_CONFIG = read('vitest.config.ts');
const SAVED = read('useSavedNumber.ts');
const PAGE = read('RoomsPage-stay.vue');
const PAGE_WRONG = read('RoomsPage-stay-wrong.vue');

const PAGE_TONIGHT = await pretty(edit(PAGE,
  ['const STAYS = [1, 2, 3, 4, 5, 6, 7, 14]\n', `const STAYS = [1, 2, 3, 4, 5, 6, 7, 14]

// Today in the guest's own time zone. The server, in its time zone and a moment earlier, may be on
// another day: the text is allowed to differ, and the browser's version wins.
const tonight = new Intl.DateTimeFormat('en-IE', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
}).format(new Date())
`],
  ['  <label class="stay">', '  <p data-allow-mismatch="text">For a stay from tonight, {{ tonight }}.</p>\n  <label class="stay">'],
), 'vue');

export const DAY31 = { viteConfig: VITE_CONFIG, vitestConfig: VITEST_CONFIG, saved: SAVED, roomsPage: PAGE };

export default {
  description: 'Day 31 of Vue for Laravel developers: hydration and browser-only code. What hydration does, a mismatch made by reading localStorage too early, mismatch details in demo builds, and where browser-only code goes.',
  practiceTime: '45–60 min',
  goal: 'The rooms page shows prices for the stay a guest picked, kept for their next visit, and hydrates without a single mismatch.',
  intro: [
    'The server sends the rooms as HTML; the browser then runs the same components and **hydrates** the page. Hydration only works if both sides draw the same thing. Today the rooms page gets a choice that only the browser knows, the length of the guest’s stay, and with it the most common way to break hydration, and the way to avoid it.',
  ],
  sections: [
    {
      title: 'Hydration',
      blocks: [
        {
          title: '1. What the browser does with the HTML',
          text: [
            'When the client entry calls `mount` on an app made with `createSSRApp`, Vue does not draw the page. It runs every component as usual, and walks the HTML that is already there alongside what the components would draw: element by element, text by text, using the `<!--[-->` markers for fragments. It keeps the elements, attaches the event listeners to them, and from then on the page is an app.',
            'A **hydration mismatch** is a place where the two differ. Vue repairs text it finds different, but not every mismatch: a different element, or a `v-if` that went the other way, makes it throw away that part of the page and draw it again, and an attribute that differs is left as the server made it. In each case the guest sees the page change as it loads, and work was done twice.',
          ],
        },
        {
          title: '2. Mismatches worth reading',
          text: [
            'In development, Vue says what differs. A production build only says that something did, to stay small. Vue’s `__VUE_PROD_HYDRATION_MISMATCH_DETAILS__` flag puts the details back; here it is on for every build but the production one, the demos included. The config becomes a function, to know the mode:',
          ],
          path: 'vite.config.ts',
          project: true,
          defer: true,
          code: VITE_CONFIG,
        },
        {
          text: ['The test config builds on the Vite config, so it calls that function too:'],
          path: 'vitest.config.ts',
          project: true,
          code: VITEST_CONFIG,
        },
      ],
    },
    {
      title: 'A choice only the browser knows',
      blocks: [
        {
          title: '3. Prices for a stay, read too early',
          text: [
            'Guests want the price of their stay, not of one night. The page gets a choice of stays, kept in `localStorage` for the next visit. A first version reads it in setup, with one night for the server, which has no `localStorage`:',
          ],
          path: 'src/pages/RoomsPage.vue',
          project: true,
          aside: true,
          code: PAGE_WRONG,
          demo: { wrong: true, height: 1000, open: 'rooms/', paths: ['/rooms'], caption: 'Open the demo in a new tab with the console open, pick 3 nights, and reload: the server sent prices for 1 night, the browser drew 3, and the console lists every difference.' },
          after: [
            'It works on the first visit. On the next one, the server renders one night and the browser three: every price is a mismatch, and the page shows one-night prices until the JavaScript has run. `import.meta.env.SSR` made the server side safe, but not the same.',
          ],
        },
        {
          title: '4. Read after mounting',
          text: [
            'The rule: the first render in the browser must be the server’s render. Anything only the browser knows is applied after mounting, in `onMounted`, which the server never runs. A composable keeps that in one place:',
          ],
          path: 'src/composables/useSavedNumber.ts',
          project: true,
          defer: true,
          code: SAVED,
          after: ['The watcher that saves starts after the saved value is read, so reading it does not write it back.'],
        },
        {
          path: 'src/pages/RoomsPage.vue',
          project: true,
          code: PAGE,
          demo: { height: 1000, open: 'rooms/', paths: ['/rooms'], caption: 'Pick 3 nights and reload with the console open: the page arrives with one-night prices, hydrates without a warning, and then shows 3 nights.' },
          after: [
            'The page hydrates as the server made it, then changes to the saved stay as an ordinary update. The guest still sees the one-night prices for a moment, but nothing is drawn twice, and nothing goes wrong.',
          ],
        },
      ],
    },
    {
      title: 'Browser-only code',
      blocks: [
        {
          title: '5. Where it goes',
          table: [
            ['Code that needs', 'Goes'],
            ['`window`, `document`, `localStorage`, the size of the screen', 'In `onMounted`, in a component or a composable'],
            ['A value that may differ between the server and the browser, such as the time', 'In `onMounted` too, or in an element marked `data-allow-mismatch` when the difference is expected'],
            ['A module that is only for one side, such as the mock API’s browser worker', 'Behind `import.meta.env.SSR`, which Vite sets at build time, so the other build leaves the code out'],
            ['A library that touches `window` as soon as it is imported', 'A dynamic `import()` inside `onMounted`'],
          ],
          after: [
            'The staff pages break these rules freely: the session store reads `localStorage` as it is made. That is safe only because the server never renders them, as the [server entry](L#30) makes sure. A page that moves to the server needs the same care as the rooms page.',
          ],
        },
      ],
    },
  ],
  php: {
    text: ['A PHP page that the browser’s JavaScript improves has the same split:'],
    blocks: [
      {
        path: 'rooms.php',
        lang: 'php',
        fragment: true,
        code: String.raw`<select id="nights">
    <option value="1" selected>1 night</option>
    <option value="3">3 nights</option>
</select>
<script>
    // Only the browser knows what the guest picked last time.
    nights.value = localStorage.getItem('rooms.nights') ?? '1'
</script>`,
        after: [
          'PHP cannot know the saved choice either, so it renders the default and a script applies the choice afterwards: the fix of today, by hand. The difference is that a script there changes whatever HTML it finds, and Vue expects to find exactly the HTML it would make itself.',
        ],
      },
    ],
  },
  practice: {
    summary: 'One guide page and one exercise',
    text: [
      'Read the [Client Hydration](https://vuejs.org/guide/scaling-up/ssr#client-hydration) and [Writing SSR-friendly Code](https://vuejs.org/guide/scaling-up/ssr#writing-ssr-friendly-code) parts of the SSR guide.',
      '**Exercise.** Above the choice of stay, say from which day the stay starts: “For a stay from tonight, Wednesday 9 December.”, in the guest’s own time zone. The server may be on another day, near midnight, and that must not count as a mismatch.',
    ],
    blocks: [
      {
        solution: true,
        path: 'src/pages/RoomsPage.vue',
        project: true,
        aside: true,
        noFormat: true,
        code: PAGE_TONIGHT,
        after: [
          '`data-allow-mismatch="text"` tells hydration that this element’s text may differ, and to take the browser’s. It also takes `children`, `class`, `style` and `attribute`; without a value, any of them. Use it for differences that are expected, never to silence one that is a bug.',
        ],
      },
    ],
  },
  next: 'Tomorrow: the rooms come from the API, loaded on the server, and their data travels to the browser with the page.',
};
