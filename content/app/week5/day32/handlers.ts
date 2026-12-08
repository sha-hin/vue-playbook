import { delay, http, HttpResponse } from 'msw'
import { isBookingStatus } from '../data/bookings'
import type { Booking, BookingInput } from '../types'
import { seedBookings, seedRooms } from './seed'

// The mock API's data lives in memory, like a server's database: a reload starts it over.
const bookings = new Map<number, Booking>(seedBookings().map((booking) => [booking.id, booking]))
const rooms = seedRooms()

// A real network takes time, and so does the mock: loading states show in development too.
const LATENCY_MS = 400

// The staff accounts of the mock API. A real API keeps a password hash, never the password; the mock only
// needs one account to sign in with.
const STAFF = [{ name: 'Front desk', email: 'staff@example.com', password: 'demo-password' }]

// The tokens the mock API has handed out. They are kept in localStorage, so that reloading the page does
// not end every session: a real server keeps its sessions too.
const TOKENS_KEY = 'mock-api.tokens'

function readTokens(): Set<string> {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(TOKENS_KEY) ?? '[]')
    return new Set(Array.isArray(saved) ? saved.filter((token) => typeof token === 'string') : [])
  } catch (error) {
    console.error('The mock API could not read its tokens:', error)
    return new Set()
  }
}

function saveTokens(tokens: Set<string>): void {
  try {
    localStorage.setItem(TOKENS_KEY, JSON.stringify([...tokens]))
  } catch (error) {
    console.error('The mock API could not save its tokens:', error)
  }
}

// The token a request carries, as \`Authorization: Bearer <token>\`, if the mock API handed it out.
function tokenOf(request: Request): string | null {
  const token = request.headers.get('Authorization')?.replace(/^Bearer /, '') ?? null
  return token !== null && readTokens().has(token) ? token : null
}

function unauthorized(): Response {
  return HttpResponse.json({ message: 'Sign in first.' }, { status: 401 })
}

const DAY = /^\d{4}-\d{2}-\d{2}$/

type Checked = { input: BookingInput } | { errors: Record<string, string[]> }

// Checks the fields of a booking sent to the API, as a server would. For a change, the fields not sent
// keep their value in \`current\`.
function checkInput(body: unknown, current?: Booking): Checked {
  const sent = typeof body === 'object' && body !== null ? body : {}
  const field = (name: keyof BookingInput): unknown =>
    name in sent ? (sent as Record<string, unknown>)[name] : current?.[name]
  const guest = field('guest')
  const room = field('room')
  const checkIn = field('checkIn')
  const checkOut = field('checkOut')
  const rate = field('nightlyRateCents')

  const errors: Record<string, string[]> = {}
  if (typeof guest !== 'string' || guest.trim() === '') {
    errors.guest = ['Enter the guest’s name.']
  }
  if (typeof room !== 'string' || room.trim() === '') {
    errors.room = ['Enter the room.']
  }
  if (typeof checkIn !== 'string' || !DAY.test(checkIn)) {
    errors.checkIn = ['Enter the day the guest arrives.']
  }
  if (typeof checkOut !== 'string' || !DAY.test(checkOut)) {
    errors.checkOut = ['Enter the day the guest leaves.']
  } else if (typeof checkIn === 'string' && checkOut <= checkIn) {
    errors.checkOut = ['The guest leaves at least one night after arriving.']
  }
  if (typeof rate !== 'number' || !Number.isInteger(rate) || rate <= 0) {
    errors.nightlyRateCents = ['Enter the price of a night.']
  }
  if (
    Object.keys(errors).length > 0 ||
    typeof guest !== 'string' ||
    typeof room !== 'string' ||
    typeof checkIn !== 'string' ||
    typeof checkOut !== 'string' ||
    typeof rate !== 'number'
  ) {
    return { errors }
  }

  const input = {
    guest: guest.trim(),
    room: room.trim(),
    checkIn,
    checkOut,
    nightlyRateCents: rate,
  }
  // What only the server can know: whether the room is free on those nights.
  const clash = [...bookings.values()].find(
    (other) =>
      other.id !== current?.id &&
      other.status !== 'cancelled' &&
      other.room === input.room &&
      other.checkIn < input.checkOut &&
      input.checkIn < other.checkOut,
  )
  if (clash !== undefined) {
    return {
      errors: {
        room: [
          `${input.room} is booked from ${clash.checkIn} to ${clash.checkOut}, by ${clash.guest}.`,
        ],
      },
    }
  }
  return { input }
}

function invalid(errors: Record<string, string[]>): Response {
  return HttpResponse.json({ message: 'Some fields need a change.', errors }, { status: 422 })
}

export const handlers = [
  // Public: no token. '*/' matches the API at any address: in the browser it is this page's own, on the
  // server the address the server reaches the API at.
  http.get('*/api/rooms', async () => {
    await delay(LATENCY_MS)
    return HttpResponse.json(rooms)
  }),

  // A real API would store the reports for the team; the mock shows them in this page's console.
  http.post('/api/errors', async ({ request }) => {
    const report: unknown = await request.json().catch(() => null)
    console.info('The mock API received an error report:', report)
    return new HttpResponse(null, { status: 204 })
  }),

  http.post('/api/login', async ({ request }) => {
    await delay(LATENCY_MS)
    const body: unknown = await request.json().catch(() => null)
    const email = typeof body === 'object' && body !== null && 'email' in body ? body.email : null
    const password =
      typeof body === 'object' && body !== null && 'password' in body ? body.password : null
    if (typeof email !== 'string' || typeof password !== 'string') {
      return HttpResponse.json({ message: 'An email and a password are needed.' }, { status: 422 })
    }
    const account = STAFF.find(
      (candidate) =>
        candidate.email === email.trim().toLowerCase() && candidate.password === password,
    )
    if (account === undefined) {
      return HttpResponse.json({ message: 'The email or the password is wrong.' }, { status: 401 })
    }
    const token = crypto.randomUUID()
    saveTokens(readTokens().add(token))
    return HttpResponse.json({
      token,
      user: { name: account.name, email: account.email },
    })
  }),

  http.post('/api/logout', async ({ request }) => {
    await delay(LATENCY_MS)
    const token = tokenOf(request)
    if (token === null) {
      return unauthorized()
    }
    const tokens = readTokens()
    tokens.delete(token)
    saveTokens(tokens)
    return new HttpResponse(null, { status: 204 })
  }),

  http.get('/api/bookings', async ({ request }) => {
    await delay(LATENCY_MS)
    if (tokenOf(request) === null) {
      return unauthorized()
    }
    return HttpResponse.json([...bookings.values()])
  }),

  http.post('/api/bookings', async ({ request }) => {
    await delay(LATENCY_MS)
    if (tokenOf(request) === null) {
      return unauthorized()
    }
    const checked = checkInput(await request.json().catch(() => null))
    if ('errors' in checked) {
      return invalid(checked.errors)
    }
    const booking: Booking = {
      id: Math.max(0, ...bookings.keys()) + 1,
      ...checked.input,
      status: 'pending',
    }
    bookings.set(booking.id, booking)
    return HttpResponse.json(booking, { status: 201 })
  }),

  http.get<{ id: string }>('/api/bookings/:id', async ({ params, request }) => {
    await delay(LATENCY_MS)
    if (tokenOf(request) === null) {
      return unauthorized()
    }
    const booking = bookings.get(Number(params.id))
    if (booking === undefined) {
      return HttpResponse.json({ message: `Booking ${params.id} does not exist.` }, { status: 404 })
    }
    return HttpResponse.json(booking)
  }),

  http.patch<{ id: string }>('/api/bookings/:id', async ({ params, request }) => {
    await delay(LATENCY_MS)
    if (tokenOf(request) === null) {
      return unauthorized()
    }
    const booking = bookings.get(Number(params.id))
    if (booking === undefined) {
      return HttpResponse.json({ message: `Booking ${params.id} does not exist.` }, { status: 404 })
    }
    if (booking.status === 'cancelled') {
      return HttpResponse.json({ message: 'A cancelled booking cannot change.' }, { status: 409 })
    }
    const body: unknown = await request.json().catch(() => null)

    // A change of status, or of the booking's fields.
    if (typeof body === 'object' && body !== null && 'status' in body) {
      if (!isBookingStatus(body.status)) {
        return HttpResponse.json(
          { message: 'The status must be confirmed, pending or cancelled.' },
          { status: 422 },
        )
      }
      booking.status = body.status
      return HttpResponse.json(booking)
    }
    const checked = checkInput(body, booking)
    if ('errors' in checked) {
      return invalid(checked.errors)
    }
    Object.assign(booking, checked.input)
    return HttpResponse.json(booking)
  }),
]
