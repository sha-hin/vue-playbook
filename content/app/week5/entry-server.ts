import { renderToString } from 'vue/server-renderer'
import { createMemoryHistory } from 'vue-router'
import { createApp } from './app'

export interface RenderedPage {
  /** The app's HTML for the page, or null for a page the browser draws itself, such as the staff area. */
  html: string | null
}

/** Renders the page at `url`, a path such as /rooms, with an app of its own. */
export async function render(url: string): Promise<RenderedPage> {
  const { app, router } = createApp(createMemoryHistory(), true)
  // Only the public pages are rendered here. The others are left to the browser before anything of them
  // runs: the staff area's guard reads a session that only the browser has.
  if (router.resolve(url).meta.serverRendered !== true) {
    return { html: null }
  }
  await router.push(url)
  await router.isReady()
  return { html: await renderToString(app) }
}
