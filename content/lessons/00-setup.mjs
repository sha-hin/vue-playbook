// Day 0 · Setup: Node.js, the editor and its Vue extension, Vue DevTools, and the two companions. No app yet.

export default {
  description: 'Install Node.js 26 LTS, set up VS Code with the official Vue extension, add Vue DevTools to your browser, and meet the Vue tutorial and guide, the companions of every Vue Playbook day.',
  intro: [
    'Four things, about 30 minutes in total: **Node.js** (it runs the tools that build a Vue app, not the app itself), an **editor that understands Vue files**, **Vue DevTools** in your browser, and the two free companions you will use next to every lesson.',
    'Every file in this course was type-checked, linted and built on **Node.js 26.14**, the current LTS line, with the exact versions create-vue installs today: Vue 3.5, Vite 8, TypeScript 6.0 and vue-tsc 3.4.',
  ],
  sections: [
    {
      title: 'Install Node.js',
      text: [
        'A Vue app runs in the browser. Node.js runs the tools around it on your machine: the dev server, the type checker, the linter and the production build. It plays the part PHP’s CLI plays for Composer and Artisan.',
        'Install the **LTS** release, Node.js 26, from [nodejs.org/en/download](https://nodejs.org/en/download). It comes with **npm**, the package manager. If you already have Node.js, any version that create-vue accepts is fine: 22.18 or newer, or 24.12 or newer.',
      ],
      blocks: [
        {
          title: 'Check it',
          text: ['Open a **new** terminal, so it picks up the new `PATH`, then:'],
          path: 'terminal',
          lang: 'shell',
          fragment: true,
          code: 'node -v',
          output: 'v26.14.0',
          after: [
            'Any 26.x is fine. `npm -v` prints the npm that came with it.',
            'npm is Composer for JavaScript: `package.json` is your `composer.json`, `package-lock.json` is `composer.lock`, and `node_modules/` is `vendor/`. `npm install` installs what `package.json` asks for and records the exact versions in the lock file, and `npm run dev` runs a script, the way `composer run` does.',
          ],
        },
      ],
    },
    {
      title: 'An editor that understands Vue',
      text: ['You want type errors while you type, inside the HTML of a component too. That comes from the official Vue extension, which runs TypeScript over your `.vue` files.'],
      blocks: [
        {
          table: [
            ['Editor', 'What to install'],
            ['VS Code', 'The **Vue (Official)** extension (id `Vue.volar`). The app you create on Day 1 also recommends ESLint, Prettier, EditorConfig and oxc: accept them when VS Code asks.'],
            ['PhpStorm or WebStorm', 'Vue support is built in, with nothing extra to install. Turn on Prettier and ESLint in the settings so the editor formats and lints the way the project does.'],
          ],
          after: [
            'Hover any name to see its type. Most early questions are answered that way, in templates as well as in scripts.',
            'If you once installed **Vetur**, the extension for Vue 2, disable it: it fights with Vue (Official) over `.vue` files.',
          ],
        },
      ],
    },
    {
      title: 'Vue DevTools',
      text: ['The browser extension shows your components as a tree, with the current value of every piece of state. When the page does not show what you expect, it answers the first question: is the data wrong, or the template?'],
      blocks: [
        {
          table: [
            ['Browser', 'Where'],
            ['Chrome, Edge, Brave', '**Vue.js devtools** in the Chrome Web Store'],
            ['Firefox', '**Vue.js devtools** in Firefox Add-ons'],
          ],
          after: [
            'The app also gets DevTools inside the page: create-vue adds `vite-plugin-vue-devtools`, which you will meet on Day 1. Either one is enough; the extension also works on apps that do not have the plugin.',
          ],
        },
      ],
    },
    {
      title: 'The two companions',
      text: ['Each lesson is short on purpose. Both of these are free and come from the Vue team, and each lesson says which parts to do that day.'],
      blocks: [
        {
          table: [
            ['Companion', 'What it is'],
            ['[The Vue tutorial](https://vuejs.org/tutorial/)', 'Short interactive steps in the browser, each with code you edit and run. Set the two switches at the top of the page to **Composition** and **SFC**, the style this course uses.'],
            ['[The Vue guide](https://vuejs.org/guide/introduction)', 'The official documentation, one page per concept. Keep the same API preference, **Composition**, in its sidebar, and read the page each lesson points to.'],
          ],
        },
      ],
    },
    {
      title: 'How to study each day',
      blocks: [
        {
          rule: 'Type the code, do not paste it. Break it on purpose, and read what vue-tsc and ESLint say.',
          text: [
            'Every report on this site is real: each version of the app was written out, type-checked with vue-tsc and linted with ESLint, and the site shows exactly what they printed. If you type the same code, you will see the same report.',
            'Every “try it” frame is the real app too: the code above it, built with Vite and running in the page. Click around in it before you read on.',
          ],
        },
        {
          title: 'Keep your own copy',
          text: [
            'You build one app through the whole course. Put it in a Git repository on Day 1 and commit at the end of every day: by Week 6 its history is a record of everything you learned, and you can always compare your code with the lesson’s.',
          ],
        },
      ],
    },
  ],
  next: 'Ready: Day 1 creates the app.',
};
