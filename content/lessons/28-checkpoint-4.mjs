// Week 4 · Day 7 · Checkpoint: broken versions of the app and the tests that catch them, and one bug the
// suite misses until it gets the test it lacks. Each broken version is folded and without change marks;
// its fix, folded, is compared with it.

import { edit } from '../app/week1.mjs';
import { pretty } from '../app/pretty.mjs';
import { FILES_DAY12 } from './12-composables.mjs';
import { DAY23 } from './23-thousands-of-bookings.mjs';
import { DAY25 } from './25-test-suite.mjs';
import { DAY27 } from './27-build-occupancy-report.mjs';

const exercise = async ({ n, title, report, path, bug, fix, why, expect }) => ({
  title: `${n}. ${title}`,
  text: report,
  blocks: [
    { path, project: true, aside: true, noDiff: true, collapse: true, noFormat: true, broken: 'test', expect, code: await pretty(bug, 'ts') },
    { solution: 'Show the fix', path, project: true, aside: true, against: 'previous', noFormat: true, code: fix, after: why },
  ],
});

const STORE = DAY23.store;
const STORE_IN_PLACE = edit(STORE, [
  '  function replace(saved: Booking): void {\n    items.value = items.value.map((booking) => (booking.id === saved.id ? saved : booking))\n  }',
  '  function replace(saved: Booking): void {\n    const index = items.value.findIndex((booking) => booking.id === saved.id)\n    if (index !== -1) {\n      items.value[index] = saved\n    }\n  }',
]);

const STORE_TEST_SEEN = await pretty(edit(DAY25.storeTest,
  ["import { beforeEach, describe, expect, it, vi } from 'vitest'\n", "import { beforeEach, describe, expect, it, vi } from 'vitest'\nimport { nextTick, watch } from 'vue'\n"],
  ["  it('keeps the list when loading it again fails'", `  it('tells the pages showing the list that a booking changed', async () => {
    const store = useBookingsStore()
    vi.mocked(request).mockResolvedValueOnce([sara, tom])
    await store.load()
    const changed = vi.fn<() => void>()
    watch(() => store.items, changed)

    vi.mocked(request).mockResolvedValueOnce({ ...tom, status: 'confirmed' })
    await store.setStatus(1043, 'confirmed')
    await nextTick()

    expect(changed).toHaveBeenCalledOnce()
  })

  it('keeps the list when loading it again fails'`],
), 'ts');

export default {
  description: 'Day 28 of Vue for Laravel developers, the Week 4 checkpoint: broken versions of the bookings app and the tests that catch them, and a bug the suite misses until it gets the test it lacks.',
  practiceTime: '45–60 min',
  goal: 'No new feature today: break the app on purpose, five times, and see whether the suite notices. Fix each version, and say why it broke and which test caught it.',
  intro: [
    'A test you have never seen fail proves nothing: it may pass whatever the code does. Each version below has one mistake in one file, and its report is the real output of `npm run test:unit -- --run --reporter=verbose`. Four are caught by a test from this week. One passes every test, and the app is broken anyway: that one needs a new test first.',
    'For each one: read the report, find the mistake, fix it in your copy of the app, and put the reason in one sentence. Then open the fix.',
  ],
  sections: [
    await exercise({
      n: 1,
      title: 'Months counted from zero',
      report: ['Someone read that JavaScript counts months from 0, and “fixed” the end of the month:'],
      path: 'src/occupancy.ts',
      expect: 'ends on the first day of the next month, across a year',
      bug: edit(DAY27.occupancy, [
        "  // Date.UTC counts months from 0, so the month's own number is the next month.\n  return {\n    start: `${month}-01`,\n    end: new Date(Date.UTC(year, number, 1)).toISOString().slice(0, 10),",
        '  return {\n    start: `${month}-01`,\n    end: new Date(Date.UTC(year, number - 1, 1)).toISOString().slice(0, 10),',
      ]),
      fix: DAY27.occupancy,
      why: [
        '`Date.UTC` does count months from 0, which is why the month’s own number, 12 for December, is already the next month: January of the next year. With `number - 1`, the end is the start, and every month has no nights.',
        'The comment that said so was deleted with the “fix”. When code looks wrong on purpose, the comment is what keeps the next person from correcting it.',
      ],
    }),
    await exercise({
      n: 2,
      title: 'A room that disappears',
      report: ['A tidy-up moved one line, so that cancelled bookings are skipped first:'],
      path: 'src/occupancy.ts',
      expect: 'lists a room with only cancelled bookings, with no nights',
      bug: edit(DAY27.occupancy, [
        "    byRoom.set(booking.room, room)\n    if (booking.status === 'cancelled') {\n      continue\n    }\n",
        "    if (booking.status === 'cancelled') {\n      continue\n    }\n    byRoom.set(booking.room, room)\n",
      ]),
      fix: DAY27.occupancy,
      why: [
        'The room only goes into the map after the `continue`, so a room whose bookings that month are all cancelled is never added. The report then says nothing of it, instead of showing it empty.',
        'A room with no nights is the one the hotel most needs to see in an occupancy report. The test exists for exactly that case.',
      ],
    }),
    await exercise({
      n: 3,
      title: 'A debounce that fires after the page is gone',
      report: ['The cleanup looked unused, and was deleted:'],
      path: 'src/composables/useDebounce.ts',
      expect: 'drops a waiting value when its scope stops',
      bug: edit(FILES_DAY12.debounce,
        ["import { onScopeDispose, shallowRef, toValue, watch } from 'vue'", "import { shallowRef, toValue, watch } from 'vue'"],
        ['\n  // A timer still waiting when the component goes away must not fire into it.\n  onScopeDispose(() => clearTimeout(timer))\n', ''],
      ),
      fix: FILES_DAY12.debounce,
      why: [
        'Without `onScopeDispose`, a timer started just before the page goes away still fires, and sets a ref nobody shows. Here it is harmless; with a debounce that loads data, it is a request for a page that is no longer there.',
        'Nothing in the app would show this bug. The test is the only thing that knows the cleanup is there for a reason.',
      ],
    }),
    await exercise({
      n: 4,
      title: 'The list of the person before, again',
      report: ['The session check in the store looked like noise, and was simplified away:'],
      path: 'src/stores/bookings.ts',
      expect: 'drops a list that arrives after a sign-out',
      bug: edit(STORE, ["      const answer = await request('/bookings', parseBookings)\n      if (asked === session) {\n        items.value = answer\n        loaded.value = true\n      }", "      items.value = await request('/bookings', parseBookings)\n      loaded.value = true"]),
      fix: STORE,
      why: [
        'The race from [the Week 3 checkpoint](L#21). Then, it took a report from a front desk to find. Now a test holds the answer back until after the sign-out, and fails at once.',
      ],
    }),
    {
      title: '5. Every test passes, and the list does not change',
      text: [
        'Someone made `replace` “cheaper”: change one item instead of building a new array. Every test passes. Cancel a booking from its card in the list: the API cancels it, and the card goes on saying pending.',
      ],
      blocks: [
        { path: 'src/stores/bookings.ts', project: true, aside: 'in-place', noDiff: true, collapse: true, noFormat: true, code: STORE_IN_PLACE, demo: { wrong: true, height: 1500, caption: 'Sign in with staff@example.com and demo-password. Click “Cancel booking” on Tom Becker’s card and confirm: the card does not change. Open another page and come back: the list loads again, and now it does.' } },
        {
          text: [
            'The store’s list holds the new booking: the test that reads `store.items` sees it, and passes. What it does not check is what the pages see. `items` is a `shallowRef`, and only a new array tells them. A test that watches the list, as a page does, fails:',
          ],
          path: 'src/__tests__/bookings.spec.ts',
          project: true,
          aside: 'in-place',
          noFormat: true,
          broken: 'test',
          keep: true,
          expect: 'tells the pages showing the list that a booking changed',
          code: STORE_TEST_SEEN,
        },
        {
          solution: 'Show the fix',
          path: 'src/stores/bookings.ts',
          project: true,
          aside: 'in-place',
          against: 'previous',
          noFormat: true,
          code: STORE,
          after: [
            'Assigning to `items.value[index]` changes the array without changing `items.value`, so no watcher and no page is told. The [shallowRef](L#23) asks for a new value, every time.',
            'Keep the new test: it is the one that knew what the app needed. A test that only checks the state it can read lets through every bug in how that state reaches the screen.',
          ],
        },
      ],
    },
  ],
  next: 'Next week: the app rendered on the server, then made interactive in the browser.',
};
