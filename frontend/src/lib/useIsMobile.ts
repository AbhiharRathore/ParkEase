import { useSyncExternalStore } from 'react'

// True below the breakpoint. Without matchMedia (tests, old browsers) it reports desktop.
export function useIsMobile(breakpoint = 768) {
  const query = `(max-width: ${breakpoint - 1}px)`
  return useSyncExternalStore(
    (onChange) => {
      if (typeof matchMedia === 'undefined') return () => {}
      const list = matchMedia(query)
      list.addEventListener('change', onChange)
      return () => list.removeEventListener('change', onChange)
    },
    () => typeof matchMedia !== 'undefined' && matchMedia(query).matches,
  )
}
