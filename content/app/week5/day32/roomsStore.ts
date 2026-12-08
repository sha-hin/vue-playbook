import { defineStore } from 'pinia'
import { ref } from 'vue'
import { errorMessage, request } from '../api'
import { parseRooms } from '../data/rooms'
import type { Room } from '../types'

export const useRoomsStore = defineStore('rooms', () => {
  const rooms = ref<Room[]>([])
  const loaded = ref(false)
  const error = ref<string | null>(null)

  /** Loads the rooms, unless they are here already: rendered on the server, they came with the page. */
  async function load(): Promise<void> {
    if (loaded.value) {
      return
    }
    try {
      rooms.value = await request('/rooms', parseRooms)
      loaded.value = true
      error.value = null
    } catch (caught) {
      error.value = errorMessage(caught)
      console.error('Could not load the rooms:', caught)
    }
  }

  return { rooms, loaded, error, load }
})
