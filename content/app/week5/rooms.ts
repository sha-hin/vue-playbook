import type { Room } from '../types'

// The rooms the public pages show. They come from the API later this week.
export const ROOMS: readonly Room[] = [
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
]
