import { addNights } from '../dates'
import type { Booking, BookingStatus, Room } from '../types'

const FIRST_NAMES = [
  'Amira',
  'Ben',
  'Chloe',
  'Daniel',
  'Elif',
  'Farah',
  'George',
  'Hana',
  'Ivan',
  'Julia',
]
const LAST_NAMES = [
  'Adams',
  'Brandt',
  'Costa',
  'Dubois',
  'Eriksen',
  'Fischer',
  'Hassan',
  'Jensen',
  'Novak',
  'Santos',
]
// Two bookings in three confirmed, one in six pending, one in six cancelled.
const STATUSES: readonly BookingStatus[] = [
  'confirmed',
  'confirmed',
  'confirmed',
  'confirmed',
  'pending',
  'cancelled',
]

// Numbers that look random but are the same on every load, from a fixed seed (the mulberry32
// generator). Math.random() would give a different hotel on every reload.
function numbersFrom(seed: number): () => number {
  let state = seed
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function pick<T>(items: readonly T[], next: () => number): T {
  const item = items[Math.floor(next() * items.length)]
  if (item === undefined) {
    throw new Error('Cannot pick from an empty list.')
  }
  return item
}

// A year of bookings for 40 more rooms, Room 101 to Room 220: one stay after another in each room.
function yearOfBookings(): Booking[] {
  const next = numbersFrom(2027)
  const bookings: Booking[] = []
  let id = 2000
  for (let floor = 1; floor <= 2; floor += 1) {
    for (let number = 1; number <= 20; number += 1) {
      const room = `Room ${floor}${String(number).padStart(2, '0')}`
      const nightlyRateCents = (80 + Math.floor(next() * 9) * 10) * 100
      let day = addNights('2027-01-01', Math.floor(next() * 4))
      while (day < '2027-12-24') {
        const nights = 1 + Math.floor(next() * 7)
        bookings.push({
          id,
          guest: `${pick(FIRST_NAMES, next)} ${pick(LAST_NAMES, next)}`,
          room,
          checkIn: day,
          checkOut: addNights(day, nights),
          nightlyRateCents,
          status: pick(STATUSES, next),
        })
        id += 1
        day = addNights(day, nights + Math.floor(next() * 3))
      }
    }
  }
  return bookings
}

// The mock API's starting data. A function, not a shared array: every call gets fresh objects.
export function seedBookings(): Booking[] {
  return [
    {
      id: 1042,
      guest: 'Sara Haddad',
      room: 'Garden 2',
      checkIn: '2027-01-14',
      checkOut: '2027-01-17',
      nightlyRateCents: 9500,
      status: 'confirmed',
    },
    {
      id: 1043,
      guest: 'Tom Becker',
      room: 'Sea View 1',
      checkIn: '2027-01-15',
      checkOut: '2027-01-22',
      nightlyRateCents: 14500,
      status: 'pending',
    },
    {
      id: 1044,
      guest: 'Lina Okafor',
      room: 'Garden 1',
      checkIn: '2027-01-16',
      checkOut: '2027-01-18',
      nightlyRateCents: 9500,
      status: 'cancelled',
    },
    {
      id: 1045,
      guest: 'Ahmed Nasser',
      room: 'Loft',
      checkIn: '2027-01-18',
      checkOut: '2027-01-21',
      nightlyRateCents: 18000,
      status: 'confirmed',
    },
    {
      id: 1046,
      guest: 'Maria Rossi',
      room: 'Sea View 2',
      checkIn: '2027-01-20',
      checkOut: '2027-01-27',
      nightlyRateCents: 14500,
      status: 'confirmed',
    },
    {
      id: 1047,
      guest: 'Jonas Berg',
      room: 'Garden 2',
      checkIn: '2027-01-23',
      checkOut: '2027-01-24',
      nightlyRateCents: 9500,
      status: 'pending',
    },
    ...yearOfBookings(),
  ]
}

// The rooms the public pages show.
export function seedRooms(): Room[] {
  return ([] = [
    {
      slug: 'garden-1',
      name: 'Garden 1',
      sleeps: 2,
      nightlyRateCents: 9500,
      description: 'A quiet double on the ground floor, with a door to the garden.',
    },
    {
      slug: 'garden-2',
      name: 'Garden 2',
      sleeps: 2,
      nightlyRateCents: 9500,
      description: 'The twin of Garden 1, with two single beds.',
    },
    {
      slug: 'sea-view-1',
      name: 'Sea View 1',
      sleeps: 3,
      nightlyRateCents: 14500,
      description: 'A double and a sofa bed, with a balcony over the bay.',
    },
    {
      slug: 'sea-view-2',
      name: 'Sea View 2',
      sleeps: 3,
      nightlyRateCents: 14500,
      description: 'The corner room, with windows on two sides of the bay.',
    },
    {
      slug: 'loft',
      name: 'Loft',
      sleeps: 4,
      nightlyRateCents: 18000,
      description: 'The top floor: two bedrooms under the roof and a kitchen.',
    },
  ])
}
