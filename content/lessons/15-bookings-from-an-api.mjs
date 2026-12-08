// Week 3 · Day 1 · Bookings from an API: a mock REST API in the browser with MSW, started before the
// app behind a VITE_ setting; a typed request() wrapper that throws ApiError; checked single bookings;
// changes saved with PATCH; and loading, error, empty and failed-change states.

import { sfc, edit } from '../app/week1.mjs';
import { FILES_DAY12 } from './12-composables.mjs';
import { WEEK2 } from './13-build-booking-drawer.mjs';
import { pretty } from '../app/pretty.mjs';

// ´ stands for a backtick and §{ for ${ inside String.raw (see build/fmt.mjs).
const js = (s, ...v) => String.raw(s, ...v).replaceAll('´', '`').replaceAll('§{', '${');

// The generated worker script, exactly as `npx msw init public` wrote it (msw 3.0.10). It contains
// backticks, so it is kept in a JSON string rather than a template literal.
const WORKER = "/* eslint-disable */\n/* tslint:disable */\n\n/**\n * Mock Service Worker.\n * @see https://github.com/mswjs/msw\n * - Please do NOT modify this file.\n */\n\nconst PACKAGE_VERSION = '3.0.10'\nconst INTEGRITY_CHECKSUM = '72d2d51b82f40f2ffe4e808c86c74c9a'\nconst IS_MOCKED_RESPONSE = Symbol('isMockedResponse')\n// Cache Storage is shared by the whole origin. Scope the cache name\n// to this registration so multiple workers do not overwrite each other.\nconst ACTIVE_CLIENTS_CACHE_NAME = `msw:active-clients:${self.registration.scope}`\nconst ACTIVE_CLIENTS_CACHE_KEY = '/__msw__/active-clients'\n\nconst activeClientIds = new Set()\n/**\n * @type {Map<string, Set<Promise<Response>>>}\n */\nconst pendingRequests = new Map()\n\n/**\n * The browser may terminate this worker at any point (idle timeout,\n * hidden page throttling, event timeout) and evaluate it again on the\n * next event, losing all in-memory state. Restore the active client IDs\n * from the storage so the worker keeps handling requests after that.\n */\nlet hasRestoredActiveClientIds = false\nlet isStoredActiveClientIdsOutdated = false\nlet activeClientIdsStorePromise = Promise.resolve()\nconst activeClientIdsRestorePromise = restoreActiveClientIds()\n  .catch((error) => {\n    console.error('[MSW] Failed to restore the active clients:', error)\n  })\n  .finally(() => {\n    hasRestoredActiveClientIds = true\n  })\n\naddEventListener('install', function () {\n  self.skipWaiting()\n})\n\naddEventListener('activate', function (event) {\n  event.waitUntil(self.clients.claim())\n})\n\naddEventListener('message', function (event) {\n  const clientId = Reflect.get(event.source || {}, 'id')\n\n  if (!clientId || !self.clients) {\n    return\n  }\n\n  event.waitUntil(\n    (async () => {\n      // Never mutate the active clients before they are restored,\n      // otherwise storing them would persist an incomplete set.\n      await activeClientIdsRestorePromise\n\n      if (event.data === 'CLIENT_CLOSE') {\n        const allClients = await self.clients.matchAll({\n          type: 'window',\n        })\n\n        activeClientIds.delete(clientId)\n        await storeActiveClientIds()\n\n        // Await any pending requests from the closing client.\n        // This makes sure that those requests are handled and not passthrough.\n        const pending = pendingRequests.get(clientId)\n        if (pending != null && pending.size > 0) {\n          await Promise.allSettled(pending)\n        }\n        pendingRequests.delete(clientId)\n\n        const remainingClients = allClients.filter((client) => {\n          return client.id !== clientId\n        })\n\n        // Unregister itself when there are no more clients\n        if (remainingClients.length === 0) {\n          await clearStoredActiveClientIds()\n          await self.registration.unregister()\n        }\n\n        const client = await self.clients.get(clientId)\n\n        if (client != null) {\n          notifyClient(client, {\n            type: 'CLIENT_CLOSED',\n          })\n        }\n\n        return\n      }\n\n      /**\n       * @note Check for the client AFTER handling \"CLIENT_CLOSE\".\n       * This prevents early return on \"!client\" in case the page has reloaded\n       * and disassociated itself from the worker. This ensures self-unregistration\n       * still fires for those pages.\n       */\n      const client = await self.clients.get(clientId)\n\n      if (!client) {\n        return\n      }\n\n      switch (event.data) {\n        case 'KEEPALIVE_REQUEST': {\n          // Retry a failed store on the next keepalive so the storage\n          // catches up with the in-memory state before the worker restarts.\n          if (isStoredActiveClientIdsOutdated) {\n            await storeActiveClientIds()\n          }\n\n          notifyClient(client, {\n            type: 'KEEPALIVE_RESPONSE',\n          })\n          break\n        }\n\n        case 'INTEGRITY_CHECK_REQUEST': {\n          notifyClient(client, {\n            type: 'INTEGRITY_CHECK_RESPONSE',\n            payload: {\n              packageVersion: PACKAGE_VERSION,\n              checksum: INTEGRITY_CHECKSUM,\n            },\n          })\n          break\n        }\n\n        case 'MOCK_ACTIVATE': {\n          activeClientIds.add(clientId)\n          await storeActiveClientIds()\n\n          notifyClient(client, {\n            type: 'MOCKING_ENABLED',\n            payload: {\n              client: {\n                id: client.id,\n                frameType: client.frameType,\n              },\n            },\n          })\n          break\n        }\n      }\n    })(),\n  )\n})\n\naddEventListener('fetch', function (event) {\n  // Bypass top-level navigations that no page has initiated (e.g. opening\n  // a new tab). Nothing ties such requests to any of the clients so they must\n  // never be resolved against the request handlers of an unrelated client.\n  if (\n    event.request.mode === 'navigate' &&\n    event.request.destination === 'document' &&\n    // Safari: \"clientId\" is empty on every navigation.\n    // Chrome: \"clientId\" is an empty string for navigations in a new tab.\n    // In an existing tab, it points to the document being navigated away from.\n    event.clientId === '' &&\n    event.request.referrer === ''\n  ) {\n    return\n  }\n\n  // Opening the DevTools triggers the \"only-if-cached\" request\n  // that cannot be handled by the worker. Bypass such requests.\n  if (\n    event.request.cache === 'only-if-cached' &&\n    event.request.mode !== 'same-origin'\n  ) {\n    return\n  }\n\n  // This request may be the one waking the worker up after the browser\n  // has terminated it. Wait for the active clients to be restored\n  // before deciding whether to handle the request.\n  if (!hasRestoredActiveClientIds) {\n    event.respondWith(\n      activeClientIdsRestorePromise.then(() => {\n        if (activeClientIds.size === 0) {\n          return fetch(event.request)\n        }\n\n        return handleRequest(event)\n      }),\n    )\n    return\n  }\n\n  // Bypass all requests when there are no active clients.\n  // Prevents the self-unregistered worked from handling requests\n  // after it's been terminated (still remains active until the next reload).\n  if (activeClientIds.size === 0) {\n    return\n  }\n\n  event.respondWith(handleRequest(event))\n})\n\n/**\n * Populate the active client IDs from the storage,\n * ignoring the clients that no longer exist.\n */\nasync function restoreActiveClientIds() {\n  const storedClientIds = await readStoredActiveClientIds()\n\n  if (storedClientIds.length === 0) {\n    return\n  }\n\n  const windowClients = await self.clients.matchAll({\n    type: 'window',\n  })\n  const windowClientIds = new Set(windowClients.map((client) => client.id))\n\n  for (const clientId of storedClientIds) {\n    if (windowClientIds.has(clientId)) {\n      activeClientIds.add(clientId)\n    }\n  }\n}\n\n/**\n * @returns {Promise<Array<string>>}\n */\nasync function readStoredActiveClientIds() {\n  const cache = await caches.open(ACTIVE_CLIENTS_CACHE_NAME)\n  const response = await cache.match(ACTIVE_CLIENTS_CACHE_KEY)\n\n  if (!response) {\n    return []\n  }\n\n  return response.json()\n}\n\n/**\n * Storing is best-effort: a failure must never prevent the client\n * from being activated or closed, in-memory state is still correct.\n * Stores are serialized so each write persists the latest state\n * and an earlier success cannot clear the flag of a later failure.\n */\nfunction storeActiveClientIds() {\n  activeClientIdsStorePromise =\n    activeClientIdsStorePromise.then(writeActiveClientIds)\n  return activeClientIdsStorePromise\n}\n\nasync function writeActiveClientIds() {\n  try {\n    const cache = await caches.open(ACTIVE_CLIENTS_CACHE_NAME)\n    await cache.put(\n      ACTIVE_CLIENTS_CACHE_KEY,\n      new Response(JSON.stringify(Array.from(activeClientIds))),\n    )\n    isStoredActiveClientIdsOutdated = false\n  } catch (error) {\n    isStoredActiveClientIdsOutdated = true\n    console.error('[MSW] Failed to store the active clients:', error)\n  }\n}\n\nasync function clearStoredActiveClientIds() {\n  try {\n    await caches.delete(ACTIVE_CLIENTS_CACHE_NAME)\n  } catch (error) {\n    console.error('[MSW] Failed to clear the stored active clients:', error)\n  }\n}\n\n/**\n * @param {FetchEvent} event\n */\nasync function handleRequest(event) {\n  const requestId = crypto.randomUUID()\n  const client = await resolveMainClient(event)\n  const requestCloneForEvents = event.request.clone()\n\n  const responsePromise = getResponse(event, client, requestId)\n\n  if (client != null) {\n    let pending = pendingRequests.get(client.id)\n\n    if (pending == null) {\n      pendingRequests.set(client.id, (pending = new Set()))\n    }\n\n    pending.add(responsePromise)\n    responsePromise\n      .finally(() => pending.delete(responsePromise))\n      .catch(() => {})\n  }\n\n  let response\n\n  try {\n    response = await responsePromise\n  } catch (error) {\n    // The request has settled without a response (e.g. a passthrough\n    // request failed with a network error). Notify the client so it\n    // can release the resources associated with this request.\n    if (client && activeClientIds.has(client.id)) {\n      notifyClient(client, {\n        type: 'REQUEST_ERROR',\n        payload: {\n          request: {\n            id: requestId,\n          },\n          error: serializeError(error),\n        },\n      })\n    }\n\n    throw error\n  }\n\n  // Send back the response clone for the \"response:*\" life-cycle events.\n  // Ensure MSW is active and ready to handle the message, otherwise\n  // this message will pend indefinitely.\n  if (client && activeClientIds.has(client.id)) {\n    const serializedRequest = await serializeRequest(requestCloneForEvents)\n\n    // Omit the body of server-sent event stream responses.\n    // Cloning such responses would prevent client-side stream cancelations\n    // from reaching the original stream (a teed stream only cancels its\n    // source once both of its branches cancel) and would buffer the\n    // entire stream into the unconsumed clone indefinitely.\n    const isEventStreamResponse = response.headers\n      .get('content-type')\n      ?.toLowerCase()\n      .startsWith('text/event-stream')\n\n    // Clone the response so both the client and the library could consume it.\n    const responseClone = isEventStreamResponse ? null : response.clone()\n\n    notifyClient(\n      client,\n      {\n        type: 'RESPONSE',\n        payload: {\n          isMockedResponse: IS_MOCKED_RESPONSE in response,\n          request: {\n            id: requestId,\n            ...serializedRequest,\n          },\n          response: {\n            type: response.type,\n            status: response.status,\n            statusText: response.statusText,\n            headers: Object.fromEntries(response.headers.entries()),\n            body: responseClone ? responseClone.body : null,\n          },\n        },\n      },\n      responseClone && responseClone.body\n        ? [serializedRequest.body, responseClone.body]\n        : [],\n    )\n  }\n\n  return response\n}\n\n/**\n * Resolve the main client for the given event.\n * Client that issues a request doesn't necessarily equal the client\n * that registered the worker. It's with the latter the worker should\n * communicate with during the response resolving phase.\n * @param {FetchEvent} event\n * @returns {Promise<Client | undefined>}\n */\nasync function resolveMainClient(event) {\n  // Navigations without a client (e.g. opening a link in a new tab, loading\n  // an iframe, or any navigation in Safari) have to be traced back to the client\n  // that has initiated them, never to the first available client.\n  if (event.request.mode === 'navigate' && event.clientId === '') {\n    return resolveNavigationClient(event)\n  }\n\n  const client = await self.clients.get(event.clientId)\n\n  if (activeClientIds.has(event.clientId)) {\n    return client\n  }\n\n  if (client?.frameType === 'top-level') {\n    return client\n  }\n\n  const allClients = await self.clients.matchAll({\n    type: 'window',\n  })\n\n  return allClients\n    .filter((client) => {\n      // Get only those clients that are currently visible.\n      return client.visibilityState === 'visible'\n    })\n    .find((client) => {\n      // Find the client ID that's recorded in the\n      // set of clients that have registered the worker.\n      return activeClientIds.has(client.id)\n    })\n}\n\n/**\n * Resolve the client that has initiated the given navigation.\n * Returns the client only if it is the single possible initiator.\n * @param {FetchEvent} event\n * @returns {Promise<Client | undefined>}\n */\nasync function resolveNavigationClient(event) {\n  const referrer = event.request.referrer\n\n  // Navigations initiated by other origins have no client to resolve them.\n  if (referrer === '' || new URL(referrer).origin !== self.location.origin) {\n    return undefined\n  }\n\n  const allClients = await self.clients.matchAll({\n    type: 'window',\n    includeUncontrolled: true,\n  })\n\n  const topLevelClients = allClients.filter((client) => {\n    return client.frameType === 'top-level'\n  })\n\n  // The referrer policy can trim the referrer down to the origin.\n  // Such a referrer does not tell the client at the root URL from any other.\n  const isOriginReferrer = referrer === `${self.location.origin}/`\n\n  const referrerClients = isOriginReferrer\n    ? []\n    : topLevelClients.filter((client) => {\n        return getClientUrl(client) === referrer\n      })\n\n  // The referrer cannot always be matched against the client\n  // (e.g. the client has changed its URL via the History API).\n  // In that case, any of the clients could have initiated the navigation.\n  const initiatorClients =\n    referrerClients.length > 0 ? referrerClients : topLevelClients\n\n  // Never guess the initiator among multiple clients.\n  // Bypass the navigation instead.\n  if (initiatorClients.length !== 1) {\n    return undefined\n  }\n\n  const [initiatorClient] = initiatorClients\n\n  if (activeClientIds.has(initiatorClient.id)) {\n    return initiatorClient\n  }\n\n  return undefined\n}\n\n/**\n * Get the client URL as it would be sent in the request referrer.\n * @param {Client} client\n * @returns {string}\n */\nfunction getClientUrl(client) {\n  const url = new URL(client.url)\n  url.hash = ''\n\n  return url.href\n}\n\n/**\n * @param {FetchEvent} event\n * @param {Client | undefined} client\n * @param {string} requestId\n * @returns {Promise<Response>}\n */\nasync function getResponse(event, client, requestId) {\n  // Clone the request because it might've been already used\n  // (i.e. its body has been read and sent to the client).\n  const requestClone = event.request.clone()\n\n  /**\n   * @param {{ request?: { headers?: Array<[string, string]> } }} [data]\n   */\n  function passthrough(data) {\n    const headers = new Headers()\n    const requestHeaders = data?.request?.headers\n\n    if (Array.isArray(requestHeaders)) {\n      // Apply the request headers provided by the client.\n      // Those reflect any modifications made in the request handlers.\n      // Use \".append()\" to support multiple headers with the same name.\n      for (const [name, value] of requestHeaders) {\n        headers.append(name, value)\n      }\n    } else {\n      for (const [name, value] of requestClone.headers) {\n        headers.append(name, value)\n      }\n    }\n\n    // Remove the \"accept\" header value that marked this request as passthrough.\n    // This prevents request alteration and also keeps it compliant with the\n    // user-defined CORS policies.\n    const acceptHeader = headers.get('accept')\n    if (acceptHeader) {\n      const values = acceptHeader.split(',').map((value) => value.trim())\n      const filteredValues = values.filter(\n        (value) => value !== 'msw/passthrough',\n      )\n\n      if (filteredValues.length > 0) {\n        headers.set('accept', filteredValues.join(', '))\n      } else {\n        headers.delete('accept')\n      }\n    }\n\n    return fetch(requestClone, { headers })\n  }\n\n  // Bypass mocking when the client is not active.\n  if (!client) {\n    return passthrough()\n  }\n\n  // Bypass initial page load requests (i.e. static assets).\n  // The absence of the immediate/parent client in the map of the active clients\n  // means that MSW hasn't dispatched the \"MOCK_ACTIVATE\" event yet\n  // and is not ready to handle requests.\n  if (!activeClientIds.has(client.id)) {\n    return passthrough()\n  }\n\n  // Notify the client that a request has been intercepted.\n  const serializedRequest = await serializeRequest(event.request)\n  const clientMessage = await sendToClient(\n    client,\n    {\n      type: 'REQUEST',\n      payload: {\n        id: requestId,\n        ...serializedRequest,\n      },\n    },\n    [serializedRequest.body],\n  )\n\n  switch (clientMessage.type) {\n    case 'MOCK_RESPONSE': {\n      return respondWithMock(clientMessage.data, event)\n    }\n\n    case 'PASSTHROUGH': {\n      return passthrough(clientMessage.data)\n    }\n  }\n\n  return passthrough()\n}\n\n/**\n * @param {unknown} error\n * @returns {{ name: string, message: string }}\n */\nfunction serializeError(error) {\n  if (error instanceof Error) {\n    return {\n      name: error.name,\n      message: error.message,\n    }\n  }\n\n  return {\n    name: 'Error',\n    message: String(error),\n  }\n}\n\n/**\n * @param {Client} client\n * @param {any} message\n * @param {Array<Transferable>} transferrables\n * @returns {Promise<any>}\n */\nfunction sendToClient(client, message, transferrables = []) {\n  return new Promise((resolve, reject) => {\n    const channel = new MessageChannel()\n\n    channel.port1.onmessage = (event) => {\n      if (event.data && event.data.error) {\n        return reject(event.data.error)\n      }\n\n      resolve(event.data)\n    }\n\n    client.postMessage(message, [\n      channel.port2,\n      ...transferrables.filter(Boolean),\n    ])\n  })\n}\n\n/**\n * Post a one-way message to the client.\n * Unlike `sendToClient`, this does not open a MessageChannel or wait\n * for a reply. The client never acknowledges these messages, so awaiting\n * them keeps the extended event pending until the browser terminates\n * the worker on its event timeout (5 minutes in Chromium), wiping its state.\n * @param {Client} client\n * @param {any} message\n * @param {Array<Transferable>} transferrables\n */\nfunction notifyClient(client, message, transferrables = []) {\n  try {\n    client.postMessage(message, transferrables.filter(Boolean))\n  } catch (error) {\n    // A one-way message must never fail its caller (e.g. a transferable\n    // that has already been detached must not reject a resolved request).\n    console.error('[MSW] Failed to notify the client:', error)\n  }\n}\n\n/**\n * @param {Response} response\n * @param {FetchEvent} event\n * @returns {Promise<Response>}\n */\nasync function respondWithMock(response, event) {\n  // Setting response status code to 0 is a no-op.\n  // However, when responding with a \"Response.error()\", the produced Response\n  // instance will have status code set to 0. Since it's not possible to create\n  // a Response instance with status code 0, handle that use-case separately.\n  if (response.status === 0) {\n    return Response.error()\n  }\n\n  let body = response.body\n\n  // Buffer the streamed mocked response body for navigation requests.\n  // The stream is transferred from the client that is being navigated\n  // away from. Once the navigation commits, that client gets destroyed\n  // and the stream will never complete, resulting in an empty document.\n  // Buffering here keeps \"event.respondWith()\" pending (the navigation\n  // cannot commit) until the entire body arrives from the client.\n  if (event.request.mode === 'navigate' && body instanceof ReadableStream) {\n    body = await new Response(body).arrayBuffer()\n  }\n\n  const mockedResponse = new Response(body, response)\n\n  Reflect.defineProperty(mockedResponse, IS_MOCKED_RESPONSE, {\n    value: true,\n    enumerable: true,\n  })\n\n  return mockedResponse\n}\n\n/**\n * @param {Request} request\n */\nasync function serializeRequest(request) {\n  return {\n    url: request.url,\n    mode: request.mode,\n    method: request.method,\n    headers: Object.fromEntries(request.headers.entries()),\n    cache: request.cache,\n    credentials: request.credentials,\n    destination: request.destination,\n    integrity: request.integrity,\n    redirect: request.redirect,\n    referrer: request.referrer,\n    referrerPolicy: request.referrerPolicy,\n    body: await request.arrayBuffer(),\n    keepalive: request.keepalive,\n  }\n}";

const PACKAGE_JSON = String.raw`{
  "name": "bookings",
  "version": "0.0.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "run-p type-check \"build-only {@}\" --",
    "preview": "vite preview",
    "build-only": "vite build",
    "type-check": "vue-tsc --build",
    "lint": "run-s \"lint:*\"",
    "lint:oxlint": "oxlint . --fix",
    "lint:eslint": "eslint . --fix --cache",
    "format": "prettier --write --experimental-cli src/"
  },
  "dependencies": {
    "vue": "^3.5.42"
  },
  "devDependencies": {
    "@tsconfig/node24": "^24.0.5",
    "@types/node": "^24.13.4",
    "@vitejs/plugin-vue": "^6.0.8",
    "@vue/eslint-config-typescript": "^14.9.0",
    "@vue/tsconfig": "^0.9.1",
    "eslint": "^10.10.0",
    "eslint-config-prettier": "^10.1.8",
    "eslint-plugin-oxlint": "~1.82.0",
    "eslint-plugin-vue": "~10.11.0",
    "jiti": "^2.7.0",
    "msw": "^3.0.10",
    "npm-run-all2": "^9.0.3",
    "oxlint": "~1.82.0",
    "prettier": "3.9.6",
    "typescript": "~6.0.0",
    "vite": "^8.2.2",
    "vite-plugin-vue-devtools": "^8.2.1",
    "vue-eslint-parser": "^10.4.1",
    "vue-tsc": "^3.3.11"
  },
  "engines": {
    "node": "^22.18.0 || >=24.12.0"
  },
  "msw": {
    "workerDirectory": [
      "public"
    ]
  }
}`;

const ENV = String.raw`# The mock API runs in the browser while this is true. Week 6 turns it off, for a real server.
VITE_MOCK_API=true`;

const ENV_DTS = String.raw`/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** "true" to answer /api requests in the browser with the mock API (src/mocks). */
  readonly VITE_MOCK_API?: string
}`;

const SEED = String.raw`import type { Booking } from '../types'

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
  ]
}`;

const PARSE = js`import type { Booking, BookingStatus } from '../types'

const STATUSES: readonly string[] = ['confirmed', 'pending', 'cancelled'] satisfies BookingStatus[]
const DAY = /^\d{4}-\d{2}-\d{2}$/

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

export function isBookingStatus(value: unknown): value is BookingStatus {
  return typeof value === 'string' && STATUSES.includes(value)
}

function isBooking(value: unknown): value is Booking {
  return (
    isRecord(value) &&
    Number.isInteger(value.id) &&
    typeof value.guest === 'string' &&
    typeof value.room === 'string' &&
    typeof value.checkIn === 'string' &&
    DAY.test(value.checkIn) &&
    typeof value.checkOut === 'string' &&
    DAY.test(value.checkOut) &&
    Number.isInteger(value.nightlyRateCents) &&
    isBookingStatus(value.status)
  )
}

/** Checks that a JSON body is one booking. */
export function parseBooking(body: unknown): Booking {
  if (!isBooking(body)) {
    throw new Error('Expected a booking.')
  }
  return body
}

/** Checks that a JSON body is a list of bookings, and says which entry is wrong when it is not. */
export function parseBookings(body: unknown): Booking[] {
  if (!Array.isArray(body)) {
    throw new Error('Expected a list of bookings.')
  }
  return body.map((entry: unknown, index) => {
    if (!isBooking(entry)) {
      throw new Error(´Entry §{index} is not a valid booking.´)
    }
    return entry
  })
}`;

const HANDLERS_RAW = (patchFails = false) => js`import { delay, http, HttpResponse } from 'msw'
import { isBookingStatus } from '../data/bookings'
import type { Booking } from '../types'
import { seedBookings } from './seed'

// The mock API's data lives in memory, like a server's database: a reload starts it over.
const bookings = new Map<number, Booking>(seedBookings().map((booking) => [booking.id, booking]))

// A real network takes time, and so does the mock: loading states show in development too.
const LATENCY_MS = 400

export const handlers = [
  http.get('/api/bookings', async () => {
    await delay(LATENCY_MS)
    return HttpResponse.json([...bookings.values()])
  }),

  http.patch<{ id: string }>('/api/bookings/:id', async ({ params, request }) => {
    await delay(LATENCY_MS)
    const booking = bookings.get(Number(params.id))
    if (booking === undefined) {
      return HttpResponse.json({ message: ´Booking §{params.id} does not exist.´ }, { status: 404 })
    }
    const body: unknown = await request.json().catch(() => null)
    const status = typeof body === 'object' && body !== null && 'status' in body ? body.status : null
    if (!isBookingStatus(status)) {
      return HttpResponse.json({ message: 'The status must be confirmed, pending or cancelled.' }, { status: 422 })
    }
    if (booking.status === 'cancelled') {
      return HttpResponse.json({ message: 'A cancelled booking cannot change.' }, { status: 409 })
    }
    booking.status = status
    return HttpResponse.json(booking)
  }),
]`;
const HANDLERS_OK = await pretty(HANDLERS_RAW(), 'ts');
// The same API with every change refused: the PATCH handler only answers 503.
const HANDLERS_DOWN = await pretty(HANDLERS_RAW().replace("import { isBookingStatus } from '../data/bookings'\n", '').slice(0, HANDLERS_RAW().replace("import { isBookingStatus } from '../data/bookings'\n", '').indexOf("  http.patch<{ id: string }>")) + `  http.patch('/api/bookings/:id', async () => {
    await delay(LATENCY_MS)
    return HttpResponse.json({ message: 'The server is down for maintenance.' }, { status: 503 })
  }),
]`, 'ts');
const HANDLERS = (down = false) => (down ? HANDLERS_DOWN : HANDLERS_OK);

const BROWSER = String.raw`import { setupWorker } from 'msw/browser'
import { handlers } from './handlers'

export const worker = setupWorker(...handlers)`;

const MAIN = js`import './assets/main.css'

import { createApp } from 'vue'
import App from './App.vue'

// The mock API answers /api requests in the browser when VITE_MOCK_API is "true" (see .env). It starts
// before the app, so that the very first request already reaches it.
async function startMockApi(): Promise<void> {
  if (import.meta.env.VITE_MOCK_API !== 'true') {
    return
  }
  const { worker } = await import('./mocks/browser')
  await worker.start({
    serviceWorker: { url: ´§{import.meta.env.BASE_URL}mockServiceWorker.js´ },
    onUnhandledFrame: 'bypass',
  })
}

try {
  await startMockApi()
} catch (error) {
  console.error('The mock API did not start; requests go to the network:', error)
}

createApp(App).mount('#app')`;

const API = await pretty(js`/** An answer from the API that is not a success: its HTTP status, and the API's message. */
export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'
  /** Sent as JSON. */
  body?: unknown
  signal?: AbortSignal
}

const API_BASE = '/api'

/**
 * Sends a request to the API and checks the JSON answer with ´parse´. Every failure throws: a network
 * error as it is, an answer that is not 2xx as an ApiError carrying the API's message.
 */
export async function request<T>(
  path: string,
  parse: (body: unknown) => T,
  options: RequestOptions = {},
): Promise<T> {
  const response = await fetch(API_BASE + path, {
    method: options.method ?? 'GET',
    headers:
      options.body === undefined
        ? { Accept: 'application/json' }
        : { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
    signal: options.signal,
  })
  const body = await readBody(response)
  if (!response.ok) {
    throw new ApiError(response.status, messageIn(body) ?? ´The API answered §{response.status}.´)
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

function messageIn(body: unknown): string | null {
  return typeof body === 'object' && body !== null && 'message' in body && typeof body.message === 'string'
    ? body.message
    : null
}`, 'ts');

const FETCH = await pretty(edit(FILES_DAY12.fetch,
  ["import { ref, shallowRef, toValue, watchEffect } from 'vue'\nimport type { MaybeRefOrGetter, Ref } from 'vue'\n", "import { ref, shallowRef, toValue, watchEffect } from 'vue'\nimport type { MaybeRefOrGetter, Ref } from 'vue'\nimport { errorMessage, request } from '../api'\n"],
  ['/**\n * Loads JSON from `url` and checks it with `parse`, and again whenever `url` changes. A request still\n * running when `url` changes, or when the component goes away, is aborted, so an old answer can never\n * overwrite a newer one.\n */', '/**\n * Loads `path` from the API and checks it with `parse`, and again whenever `path` changes. A request\n * still running when `path` changes, or when the component goes away, is aborted, so an old answer can\n * never overwrite a newer one.\n */'],
  ['  url: MaybeRefOrGetter<string>,', '  path: MaybeRefOrGetter<string>,'],
  ['    const target = toValue(url)', '    const target = toValue(path)'],
  ["      const response = await fetch(target, { signal: controller.signal })\n      if (!response.ok) {\n        throw new Error(`${response.status} ${response.statusText}`.trim())\n      }\n      data.value = parse(await response.json())", '      data.value = await request(target, parse, { signal: controller.signal })'],
  ['      error.value = caught instanceof Error ? caught.message : String(caught)', '      error.value = errorMessage(caught)'],
), 'ts');

// ── App.vue ──
const A = WEEK2.app;
const CANCEL_OLD = js`function cancel(id: number): void {
  const booking = bookings.value.find((candidate) => candidate.id === id)
  if (booking === undefined) {
    console.error(´Cannot cancel booking §{id}: it is not in the list.´)
    return
  }
  booking.status = 'cancelled'
}`;
const SET_STATUS = js`// A change the API refused, shown above the list until the next change.
const actionError = ref<string | null>(null)

async function setStatus(id: number, next: BookingStatus): Promise<void> {
  const booking = bookings.value.find((candidate) => candidate.id === id)
  if (booking === undefined) {
    console.error(´Cannot change booking §{id}: it is not in the list.´)
    return
  }
  actionError.value = null
  try {
    const saved = await request(´/bookings/§{id}´, parseBooking, {
      method: 'PATCH',
      body: { status: next },
    })
    booking.status = saved.status
  } catch (caught) {
    actionError.value = ´Booking §{id} was not changed: §{errorMessage(caught)}´
    console.error(´Could not change booking §{id}:´, caught)
  }
}`;
const DEPOSIT_OLD = js`function confirmDeposit(id: number): void {
  const booking = bookings.value.find((candidate) => candidate.id === id)
  if (booking === undefined) {
    console.error(´Cannot confirm the deposit of booking §{id}: it is not in the list.´)
    return
  }
  booking.status = 'confirmed'
}`;
const DEPOSIT_NEW = String.raw`// setStatus reports its own failures, so nobody waits for it: ´void´ says so.
function confirmDeposit(id: number): void {
  void setStatus(id, 'confirmed')
}`.replaceAll('´', '`');

const APP_SCRIPT = edit(A.script,
  ["import { parseBookings } from './data/bookings'\n", "import { errorMessage, request } from './api'\nimport { parseBooking, parseBookings } from './data/bookings'\n"],
  ["import type { StatusFilter } from './types'", "import type { BookingStatus, StatusFilter } from './types'"],
  ["const BOOKINGS_URL = `${import.meta.env.BASE_URL}data/bookings.json`\n\nconst { data, error, loading } = useFetch(BOOKINGS_URL, parseBookings)", "const { data, error, loading } = useFetch('/bookings', parseBookings)"],
  [CANCEL_OLD, SET_STATUS],
  ["    cancel(confirmingId.value)", "    void setStatus(confirmingId.value, 'cancelled')"],
  [DEPOSIT_OLD, DEPOSIT_NEW],
);
const APP_TEMPLATE = edit(A.template,
  ['    <p v-if="shown.length === 0">No bookings match the search.</p>', '    <p v-if="actionError !== null" class="action-error" role="alert">{{ actionError }}</p>\n\n    <p v-if="bookings.length === 0">No bookings yet.</p>\n    <p v-else-if="shown.length === 0">No bookings match the search.</p>'],
);
const APP_STYLE = `${A.style}\n\n.action-error {\n  margin-bottom: 16px;\n  padding: 10px 14px;\n  border-radius: 8px;\n  background: #fdecea;\n  color: #a12a21;\n}`;

const APP_FILE = await pretty(sfc(APP_SCRIPT, APP_TEMPLATE, APP_STYLE), 'vue');

export const DAY15 = { app: { script: APP_SCRIPT, template: APP_TEMPLATE, style: APP_STYLE }, handlers: HANDLERS(), api: API, parse: PARSE, fetch: FETCH, main: MAIN, envDts: ENV_DTS };

export default {
  description: 'Day 15 of Vue for Laravel developers: a mock REST API with MSW that runs in the browser, a typed fetch wrapper that turns failed answers into errors, changes saved with PATCH, and every state a request can be in.',
  practiceTime: '45–60 min',
  goal: 'The bookings come from an API at `/api/bookings`, and cancelling or confirming a deposit is saved there with a `PATCH`. When the API refuses a change, the page says so.',
  intro: [
    'A JSON file can be read; an API can also be changed. Until the app has a real server, in Week 6, it gets a **mock API**: request handlers that answer `/api/…` requests inside the browser, with real HTTP statuses and real delays. The app’s code cannot tell the difference, which is the point: the day the real server arrives, the app does not change.',
  ],
  sections: [
    {
      title: 'A mock API with MSW',
      blocks: [
        {
          title: '1. Install it',
          text: ['[Mock Service Worker](https://mswjs.io) answers requests from a service worker, the browser feature that sits between a page and the network. Install it as a development dependency, then copy its worker script into `public/`:'],
          path: 'terminal',
          lang: 'shell',
          fragment: true,
          code: 'npm install -D msw\nnpx msw init public --save',
          output: String.raw`Copying the worker script at "/home/you/projects/bookings/public"...

Worker script successfully copied!
  - public

Continue by describing the network in your application:

https://mswjs.io/docs/quick-start

Updating "msw.workerDirectory" at "/home/you/projects/bookings/package.json"...`,
          outputLabel: 'The second command prints',
        },
        {
          text: ['`npm install -D` adds `msw` under `devDependencies`, and `--save` records where the worker lives, so a later MSW update can refresh it:'],
          path: 'package.json',
          project: true,
          lang: 'json',
          code: PACKAGE_JSON,
        },
        {
          path: 'public/mockServiceWorker.js',
          project: true,
          lang: 'js',
          hideCode: true,
          defer: true,
          code: WORKER,
          after: ['`public/mockServiceWorker.js` is generated: about 700 lines that start with “Please do NOT modify this file”. Commit it, never edit it, and run `npx msw init public` again after updating MSW.'],
        },
        {
          text: ['It is not your code, so the linters leave it alone. Without this, `npm run lint` reports a warning in it, and its `--fix` would even change the file:'],
          path: 'eslint.config.ts',
          project: true,
          noFormat: true,
          code: "import { globalIgnores } from 'eslint/config'\nimport { defineConfigWithVueTs, vueTsConfigs } from '@vue/eslint-config-typescript'\nimport pluginVue from 'eslint-plugin-vue'\nimport pluginOxlint from 'eslint-plugin-oxlint'\nimport skipFormatting from 'eslint-config-prettier/flat'\n\n// To allow more languages other than `ts` in `.vue` files, uncomment the following lines:\n// import { configureVueProject } from '@vue/eslint-config-typescript'\n// configureVueProject({ scriptLangs: ['ts', 'tsx'] })\n// More info at https://github.com/vuejs/eslint-config-typescript/#advanced-setup\n\nexport default defineConfigWithVueTs(\n  {\n    name: 'app/files-to-lint',\n    files: ['**/*.{vue,ts,mts,tsx}'],\n  },\n\n  globalIgnores(['**/dist/**', '**/dist-ssr/**', '**/coverage/**', 'public/mockServiceWorker.js']),\n\n  ...pluginVue.configs['flat/essential'],\n  vueTsConfigs.recommended,\n\n  ...pluginOxlint.buildFromOxlintConfigFile('.oxlintrc.json'),\n\n  skipFormatting,\n)",
        },
      ],
    },
    {
      title: 'The API itself',
      blocks: [
        {
          title: '2. Starting data',
          text: ['The mock API needs data of its own, like a server’s database. The sample bookings from Week 1 move into the mocks folder:'],
          path: 'src/mocks/seed.ts',
          project: true,
          code: SEED,
        },
        {
          title: '3. A shared status check',
          text: ['The API and the app both need to check a status, so `isBookingStatus` is exported from the data module, which also learns to check a single booking:'],
          path: 'src/data/bookings.ts',
          project: true,
          noFormat: true,
          code: PARSE,
        },
        {
          title: '4. Request handlers',
          text: ['A **handler** matches a method and a path, and returns a response. Two endpoints are enough today: the list, and a change of status.'],
          path: 'src/mocks/handlers.ts',
          project: true,
          noFormat: true,
          code: HANDLERS(),
          after: [
            '`/api/bookings/:id` matches any id, and `params.id` holds it, as a string: everything in a url is text. `http.patch<{ id: string }>` types the params. The handler checks the body as a real server would, and answers with the statuses a real API uses: 404 for a booking that does not exist, 422 for an invalid value, 409 for a change that conflicts with the booking’s state.',
            '`HttpResponse.json` sets the `Content-Type` header and the status. `delay` waits, so a loading message actually shows.',
          ],
        },
        {
          title: '5. The worker',
          path: 'src/mocks/browser.ts',
          project: true,
          code: BROWSER,
        },
      ],
    },
    {
      title: 'Starting it before the app',
      blocks: [
        {
          title: '6. A setting in .env',
          text: [
            'Whether the mock runs is a setting, not code. Vite reads `.env` at the project root, and exposes variables whose names start with `VITE_` to the app as `import.meta.env.VITE_…`. They are always strings. Week 4 covers the rest of `.env`, including what never to put there.',
          ],
          path: '.env',
          project: true,
          lang: 'env',
          code: ENV,
        },
        {
          text: ['Declare the variable, so `import.meta.env.VITE_MOCK_API` has a type:'],
          path: 'env.d.ts',
          project: true,
          code: ENV_DTS,
        },
        {
          title: '7. main.ts',
          path: 'src/main.ts',
          project: true,
          noFormat: true,
          code: MAIN,
          after: [
            '`await` at the top level of a module is allowed in modern JavaScript, and Vite builds for browsers that support it. The app mounts only after the worker is ready; without that, the first request would leave before the mock could answer it.',
            '`await import(\'./mocks/browser\')` loads the mock only when it is needed, so with `VITE_MOCK_API` off, MSW and the handlers are not even downloaded. If the worker cannot start, the app still mounts, and its requests go to the network and fail with clear errors.',
          ],
        },
      ],
    },
    {
      title: 'A typed request function',
      blocks: [
        {
          title: '8. request() and ApiError',
          text: [
            '`fetch` resolves for any answer, a 404 or a 503 included: only a network failure rejects. Every call site would have to check `response.ok`, parse the body and dig out the message. One function does it, and turns every failure into a thrown error:',
          ],
          path: 'src/api.ts',
          project: true,
          noFormat: true,
          code: API,
          after: [
            '`ApiError` extends `Error` and adds the status, so code that catches it can tell a 404 from a 422 with `error.status`. Its message is the API’s own, which is written for people.',
            '`request<T>` is generic like the composables: `parse` decides `T`, and the result is checked before anyone sees it. `cause` keeps the original JSON error attached to the new one, for the console.',
          ],
        },
        {
          title: '9. useFetch on top of it',
          text: ['`useFetch` now takes a path on the API and calls `request`, so it gets the same error handling for free:'],
          path: 'src/composables/useFetch.ts',
          project: true,
          noFormat: true,
          defer: true,
          code: FETCH,
        },
      ],
    },
    {
      title: 'Saving changes',
      blocks: [
        {
          title: '10. PATCH, and what can go wrong',
          text: [
            'Cancelling and confirming a deposit become requests. The booking changes on the page only when the API has said yes, with the status the API sent back. A refusal is shown above the list:',
          ],
          path: 'src/App.vue',
          project: true,
          noFormat: true,
          remove: ['public/data/bookings.json'],
          code: APP_FILE,
          demo: { height: 1500, caption: 'Watch “Loading the bookings…” first. Then cancel a booking: the card changes after the API answers, about half a second later.' },
          after: [
            '`public/data/bookings.json` is deleted: the API serves the bookings now. Two empty states are now different on purpose: “No bookings yet” when the API has none, “No bookings match the search” when the filters hide them all.',
            '`void setStatus(…)` calls an async function without waiting for it. That is safe only because `setStatus` catches every failure itself; a promise nobody waits for and nobody catches would turn an error into silence.',
          ],
        },
        {
          title: '11. When the API says no',
          text: ['Take the API down for maintenance for a moment: every change answers 503.'],
          path: 'src/mocks/handlers.ts',
          project: true,
          aside: true,
          noFormat: true,
          code: HANDLERS(true),
          demo: { wrong: true, height: 1500, caption: 'Cancel any booking: it stays as it was, and the API’s reason shows above the list.' },
          after: [
            'The page stays true to the server: nothing changed there, so nothing changes here. A page that showed the booking as cancelled while the server still had it confirmed would be lying to whoever used it next.',
          ],
        },
      ],
    },
  ],
  php: {
    text: ['On the server side, the handlers are what a PHP API endpoint does:'],
    blocks: [
      {
        path: 'api/bookings.php',
        lang: 'php',
        fragment: true,
        code: String.raw`$booking = $repository->find((int) $id);
if ($booking === null) {
    http_response_code(404);
    echo json_encode(['message' => "Booking {$id} does not exist."]);
    return;
}`,
        after: [
          'The same statuses, the same JSON messages. The difference is where it runs: MSW answers inside the browser, so there is no PHP, no database and no deploy until the real API exists. And on the client side, `request` plays the part of a typed HTTP client that throws on a failed status, which PHP’s own `file_get_contents` never did either.',
        ],
      },
    ],
  },
  practice: {
    summary: 'The MSW guide and one exercise',
    text: [
      'Read the MSW [quick start](https://mswjs.io/docs/quick-start) and the page on [browser integration](https://mswjs.io/docs/integrations/browser). Open the Network tab of your browser’s developer tools while you use the app: the requests are there, answered by the service worker.',
      '**Exercise.** Add `GET /api/bookings/:id` to the mock API: the booking as JSON, or a 404 with a message. Nothing calls it yet; the details page will, tomorrow.',
    ],
    blocks: [
      {
        solution: true,
        path: 'src/mocks/handlers.ts',
        project: true,
        aside: true,
        noFormat: true,
        code: await pretty(edit(HANDLERS(), ['  http.patch<{ id: string }>', js`  http.get<{ id: string }>('/api/bookings/:id', async ({ params }) => {
    await delay(LATENCY_MS)
    const booking = bookings.get(Number(params.id))
    if (booking === undefined) {
      return HttpResponse.json({ message: ´Booking §{params.id} does not exist.´ }, { status: 404 })
    }
    return HttpResponse.json(booking)
  }),

  http.patch<{ id: string }>`]), 'ts'),
      },
    ],
  },
  next: 'Tomorrow: the app gets pages and urls, with Vue Router: the list, and a page for each booking.',
};
