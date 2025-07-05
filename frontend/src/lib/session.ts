import { useSyncExternalStore } from 'react'
import type { Role, Session } from './types'

const KEY = 'parkease.session'
const listeners = new Set<() => void>()

// Storage can throw (private windows, strict settings); treat that as logged out.
export function getSession(): Session | null {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? 'null')
  } catch {
    return null
  }
}

let snapshot = getSession()

export function setSession(session: Session | null) {
  snapshot = session
  try {
    if (session) localStorage.setItem(KEY, JSON.stringify(session))
    else localStorage.removeItem(KEY)
  } catch {
    // The in-memory session still works for this tab.
  }
  listeners.forEach((notify) => notify())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const useSession = () => useSyncExternalStore(subscribe, () => snapshot)

export const homeFor = (role: Role) => (role === 'admin' ? '/admin' : '/dashboard')
