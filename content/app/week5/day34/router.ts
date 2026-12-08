import { createRouter } from 'vue-router'
import type { Router, RouteRecordRaw, RouterHistory } from 'vue-router'
import DashboardLayout from '../layouts/DashboardLayout.vue'
import { useSessionStore } from '../stores/session'

// What the routes may carry in `meta`, for the type checker.
declare module 'vue-router' {
  interface RouteMeta {
    /** Only signed-in staff may see this route and every route nested in it. */
    requiresAuth?: boolean
    /** The page's title, shown in the browser's tab and read out by screen readers. */
    title?: string
    /** The server renders this route and every route nested in it; the browser hydrates it. */
    serverRendered?: boolean
  }
}

const routes: RouteRecordRaw[] = [
  {
    path: '/rooms',
    component: () => import('../layouts/PublicLayout.vue'),
    meta: { serverRendered: true },
    children: [
      { path: '', name: 'rooms', component: () => import('../pages/RoomsPage.vue') },
      {
        path: ':slug',
        name: 'room',
        component: () => import('../pages/RoomPage.vue'),
        props: true,
      },
    ],
  },
  {
    path: '/login',
    name: 'login',
    meta: { title: 'Sign in' },
    component: () => import('../pages/LoginPage.vue'),
  },
  {
    path: '/',
    component: DashboardLayout,
    meta: { requiresAuth: true },
    children: [
      { path: '', name: 'bookings', component: () => import('../pages/BookingsPage.vue') },
      {
        path: 'bookings/new',
        name: 'new-booking',
        meta: { title: 'New booking' },
        component: () => import('../pages/NewBookingPage.vue'),
      },
      {
        path: 'bookings/:id(\\d+)',
        name: 'booking',
        meta: { title: 'Booking' },
        component: () => import('../pages/BookingPage.vue'),
        props: (route) => ({ id: Number(route.params.id) }),
      },
      {
        path: 'bookings/:id(\\d+)/edit',
        name: 'edit-booking',
        meta: { title: 'Edit booking' },
        component: () => import('../pages/EditBookingPage.vue'),
        props: (route) => ({ id: Number(route.params.id) }),
      },
      {
        path: 'guests',
        name: 'guests',
        meta: { title: 'Guests' },
        component: () => import('../pages/GuestsPage.vue'),
      },
      {
        path: 'reports/occupancy',
        name: 'occupancy',
        meta: { title: 'Occupancy' },
        component: () => import('../pages/OccupancyPage.vue'),
      },
      {
        path: 'guests/:name',
        name: 'guest',
        meta: { title: 'Guest' },
        component: () => import('../pages/GuestPage.vue'),
        props: true,
      },
    ],
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    meta: { title: 'Page not found' },
    component: () => import('../pages/NotFoundPage.vue'),
  },
]

/** The app's router, with the history of where it runs: the browser's, or one in memory on the server. */
export function createAppRouter(history: RouterHistory): Router {
  const router = createRouter({ history, routes })

  // Before every navigation: a protected page sends staff who are not signed in to the sign-in page, which
  // brings them back to it afterwards.
  router.beforeEach((to) => {
    if (to.meta.requiresAuth === true && !useSessionStore().signedIn) {
      return { name: 'login', query: { redirect: to.fullPath } }
    }
    return true
  })

  return router
}
