import { useSyncExternalStore } from 'react'

function subscribe(on: () => void) {
  window.addEventListener('online', on)
  window.addEventListener('offline', on)
  return () => { window.removeEventListener('online', on); window.removeEventListener('offline', on) }
}

/** Follows the browser's online flag; the banner in App reads it, requests still report their own errors. */
export function useOnline(): boolean {
  return useSyncExternalStore(subscribe, () => navigator.onLine, () => true)
}
