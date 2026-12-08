import { stringify } from 'devalue'
import { renderToString } from 'vue/server-renderer'
import { createMemoryHistory } from 'vue-router'
import { configureApiOrigin } from './api'
import { createApp } from './app'

// The mock API answers the server's own requests too, when it answers the browser's.
if (import.meta.env.VITE_MOCK_API === 'true') {
  await import('./mocks/node')
}

/** What a page tells the server while it renders, through useSSRContext(). */
export interface PageContext {
  /** The HTTP status for the page, when it is not 200. */
  status?: number
}

export interface RenderedPage {
  /** The app's HTML for the page, or null for a page the browser draws itself, such as the staff area. */
  html: string | null
  /** Tags for the page's <head>: here, the state of its stores. */
  head: string
  status: number
}

/**
 * Renders the page at `url`, a path such as /rooms, with an app of its own. `apiOrigin` is where this
 * server reaches the API, such as http://localhost:5173.
 */
export async function render(url: string, apiOrigin: string): Promise<RenderedPage> {
  configureApiOrigin(apiOrigin)
  // The same base as the browser's history, so links point where they do in the browser.
  const { app, router, pinia } = createApp(createMemoryHistory(import.meta.env.BASE_URL), true)
  // Only the public pages are rendered here. The others are left to the browser before anything of them
  // runs: the staff area's guard reads a session that only the browser has.
  if (router.resolve(url).meta.serverRendered !== true) {
    return { html: null, head: '', status: 200 }
  }
  await router.push(url)
  await router.isReady()
  // An error in a component does not stop renderToString: Vue logs it and renders the rest, and the page
  // would go out half empty with a 200. The first one is kept, and thrown once the render is done, so the
  // server answers 500.
  let failure: unknown = null
  app.config.errorHandler = (error) => {
    failure ??= error
  }
  const context: PageContext = {}
  const html = await renderToString(app, context)
  if (failure !== null) {
    throw failure
  }
  // What the stores hold after the render, for the browser to start from. devalue writes it as JSON
  // that cannot end the <script> early: a `<` in the data is written as \u003C.
  const state = stringify(pinia.state.value)
  return {
    html,
    head: `<script id="app-state" type="application/json">${state}</script>`,
    status: context.status ?? 200,
  }
}
