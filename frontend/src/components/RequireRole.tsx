import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import { homeFor, useSession } from '@/lib/session'
import type { Role } from '@/lib/types'

// The server checks the role on every request; these guards only keep people
// away from screens that would fail anyway.
export function RequireRole({ role, children }: { role: Role; children: ReactNode }) {
  const session = useSession()
  const { pathname, search } = useLocation()
  if (!session)
    return <Navigate replace to={`/login?next=${encodeURIComponent(pathname + search)}`} />
  if (session.role !== role) return <Navigate replace to={homeFor(session.role)} />
  return children
}

export function GuestOnly({ children }: { children: ReactNode }) {
  const session = useSession()
  return session ? <Navigate replace to={homeFor(session.role)} /> : children
}
