import type { Room } from '../types'

function isRoom(value: unknown): value is Room {
  return (
    typeof value === 'object' &&
    value !== null &&
    'slug' in value &&
    typeof value.slug === 'string' &&
    'name' in value &&
    typeof value.name === 'string' &&
    'sleeps' in value &&
    Number.isInteger(value.sleeps) &&
    'nightlyRateCents' in value &&
    Number.isInteger(value.nightlyRateCents) &&
    'description' in value &&
    typeof value.description === 'string'
  )
}

/** Checks that a JSON body is a list of rooms. */
export function parseRooms(body: unknown): Room[] {
  if (!Array.isArray(body) || !body.every(isRoom)) {
    throw new Error('Expected a list of rooms.')
  }
  return body
}
