import { onMounted, ref, watch } from 'vue'
import type { Ref } from 'vue'

/**
 * A number the visitor chose, kept in localStorage for their next visit. The first render, on the server
 * and in the browser alike, uses `fallback`; the saved value takes over once the page is mounted, so
 * hydration finds the HTML the server made.
 */
export function useSavedNumber(
  key: string,
  fallback: number,
  isValid: (value: number) => boolean,
): Ref<number> {
  const value = ref(fallback)

  onMounted(() => {
    try {
      const saved = Number(localStorage.getItem(key))
      if (isValid(saved)) {
        value.value = saved
      }
    } catch (error) {
      console.error(`Could not read ${key}; the page starts from ${fallback}:`, error)
    }
    // Saved from now on: before mounting, the value is only the fallback.
    watch(value, (next) => {
      try {
        localStorage.setItem(key, String(next))
      } catch (error) {
        console.error(`Could not save ${key}; it lasts until the page is closed:`, error)
      }
    })
  })

  return value
}
