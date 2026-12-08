import { API_URL } from './config'

/** An answer from the API that is not a success: its HTTP status, and the API's message. */
export class ApiError extends Error {
  readonly status: number
  /** For a 422: the API's message for each field it refused, by field name. */
  readonly fields: Readonly<Record<string, string>>

  constructor(status: number, message: string, fields: Record<string, string> = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.fields = fields
  }
}

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'
  /** Sent as JSON. */
  body?: unknown
  signal?: AbortSignal
  /** Sent instead of the signed-in staff member's token. */
  token?: string
}

export interface ApiAuth {
  /** The token to send, or null when nobody is signed in. */
  token: () => string | null
  /** Called when the API refuses a token that was sent: the session is over. */
  onUnauthorized: () => void
}

// Set once by main.ts. api.ts imports no store: the stores import it.
let auth: ApiAuth = { token: () => null, onUnauthorized: () => undefined }

// Where the API is reached from, in front of API_URL. In the browser nothing: a path such as /api is
// on this site. The server has no page to be relative to, and sets one, such as http://localhost:5173.
let origin = ''

export function configureApiOrigin(value: string): void {
  origin = value.replace(/\/$/, '')
}

export function configureApi(value: ApiAuth): void {
  auth = value
}

/**
 * Sends a request to the API and checks the JSON answer with `parse`. Every failure throws: a network
 * error as it is, an answer that is not 2xx as an ApiError carrying the API's message.
 */
export async function request<T>(
  path: string,
  parse: (body: unknown) => T,
  options: RequestOptions = {},
): Promise<T> {
  const token = options.token ?? auth.token()
  const headers = new Headers({ Accept: 'application/json' })
  if (options.body !== undefined) {
    headers.set('Content-Type', 'application/json')
  }
  if (token !== null) {
    headers.set('Authorization', `Bearer ${token}`)
  }
  const response = await fetch(origin + API_URL + path, {
    method: options.method ?? 'GET',
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
    signal: options.signal,
  })
  const body = await readBody(response)
  if (!response.ok) {
    if (response.status === 401 && token !== null) {
      auth.onUnauthorized()
    }
    throw new ApiError(
      response.status,
      messageIn(body) ?? `The API answered ${response.status}.`,
      fieldsIn(body),
    )
  }
  return parse(body)
}

/** A message for people, from anything that was thrown. */
export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

// An empty answer is null. A success that is not JSON is an error; a failure that is not JSON (an HTML
// error page from a proxy) only loses its message.
async function readBody(response: Response): Promise<unknown> {
  const text = await response.text()
  if (text === '') {
    return null
  }
  try {
    return JSON.parse(text)
  } catch (error) {
    if (response.ok) {
      throw new Error('The API answered with something that is not JSON.', { cause: error })
    }
    return null
  }
}

// The first message for each field, from an answer like { "errors": { "guest": ["Enter a name."] } }.
function fieldsIn(body: unknown): Record<string, string> {
  const fields: Record<string, string> = {}
  if (typeof body !== 'object' || body === null || !('errors' in body)) {
    return fields
  }
  const errors: unknown = body.errors
  if (typeof errors !== 'object' || errors === null) {
    return fields
  }
  for (const [name, messages] of Object.entries(errors)) {
    if (Array.isArray(messages) && typeof messages[0] === 'string') {
      fields[name] = messages[0]
    }
  }
  return fields
}

function messageIn(body: unknown): string | null {
  return typeof body === 'object' &&
    body !== null &&
    'message' in body &&
    typeof body.message === 'string'
    ? body.message
    : null
}
