import { setupServer } from 'msw/node'
import { handlers } from './handlers'

// The mock API for the requests the server makes while it renders a page. It starts when this module
// is first imported.
export const server = setupServer(...handlers)
server.listen({ onUnhandledFrame: 'bypass' })

// In development, Vite runs this module again after a change to it: the old mock stops first.
import.meta.hot?.dispose(() => {
  server.close()
})
