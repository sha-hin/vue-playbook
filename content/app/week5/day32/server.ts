import fs from 'node:fs/promises'
import express from 'express'
import type { ViteDevServer } from 'vite'

// What src/entry-server.ts exports, as this file sees it: in development through Vite, in production
// from the build in dist/server.
interface ServerEntry {
  render: (
    url: string,
    apiOrigin: string,
  ) => Promise<{ html: string | null; head: string; status: number }>
}

const isProduction = process.env.NODE_ENV === 'production'
const port = Number(process.env.PORT ?? 5173)
// Where the app is served, ending with a slash: / or a folder such as /bookings/.
const base = process.env.BASE ?? '/'
// Where the server reaches the API while it renders. The mock API answers any address; a real API
// reached through this same server needs its own address here.
const apiOrigin = process.env.API_ORIGIN ?? `http://localhost:${port}`

// In production the page template is read once: the build does not change while the server runs.
const productionTemplate = isProduction
  ? await fs.readFile('./dist/client/index.html', 'utf-8')
  : ''

const app = express()

let vite: ViteDevServer | undefined
if (!isProduction) {
  // In development Vite runs inside this server: it compiles the files on request, as npm run dev did.
  const { createServer } = await import('vite')
  vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', base })
  app.use(vite.middlewares)
} else {
  const compression = (await import('compression')).default
  const sirv = (await import('sirv')).default
  app.use(compression())
  app.use(base, sirv('./dist/client', { extensions: [] }))
}

// Every request that is not a file is a page of the app.
app.use('*all', async (req, res) => {
  const url = '/' + req.originalUrl.slice(base.length)
  try {
    let template: string
    let entry: ServerEntry
    if (vite !== undefined) {
      // Read again on every request in development, so a change shows on the next reload.
      template = await vite.transformIndexHtml(url, await fs.readFile('./index.html', 'utf-8'))
      entry = (await vite.ssrLoadModule('/src/entry-server.ts')) as ServerEntry
    } else {
      template = productionTemplate
      // A path in a variable: the build is not there when the type checker reads this file.
      const built = './dist/server/entry-server.js'
      entry = (await import(built)) as ServerEntry
    }
    const page = await entry.render(url, apiOrigin)
    const html = template
      .replace('<!--app-head-->', page.head)
      .replace('<!--app-html-->', page.html ?? '')
    res.status(page.status).set({ 'Content-Type': 'text/html' }).send(html)
  } catch (error) {
    if (error instanceof Error) {
      vite?.ssrFixStacktrace(error)
    }
    console.error(`Could not render ${url}:`, error)
    res.status(500).set({ 'Content-Type': 'text/plain' }).send('The page could not be shown.')
  }
})

app.listen(port, () => {
  console.log(`Server started at http://localhost:${port}${base}`)
})
