import { useEffect, useState } from 'react'
import ListState from '@/components/ListState'
import Pager from '@/components/Pager'
import { Input } from '@/components/ui/input'
import { api } from '@/lib/api'
import { localTime } from '@/lib/format'
import type { Page, User } from '@/lib/types'
import { useLoad } from '@/lib/useLoad'

type Driver = User & { bookings_count: number }

export default function Users() {
  const [search, setSearch] = useState('')
  const [q, setQ] = useState('')
  const [page, setPage] = useState(1)
  const users = useLoad(
    () => api<Page<Driver>>(`/api/users?q=${encodeURIComponent(q)}&page=${page}`),
    [q, page],
  )

  // Wait until typing pauses for 300ms, so one search sends one request.
  useEffect(() => {
    const timer = setTimeout(() => {
      setQ(search.trim())
      setPage(1)
    }, 300)
    return () => clearTimeout(timer)
  }, [search])

  return (
    <main className="mx-auto max-w-6xl px-4 py-6 md:px-6">
      <div className="mb-6 flex flex-wrap items-center gap-4">
        <h1 className="font-display text-3xl font-bold uppercase md:text-4xl">Drivers</h1>
        <Input
          aria-label="Search drivers"
          placeholder="Search by name or email"
          className="sm:ml-auto sm:w-72"
          maxLength={100}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      <ListState
        loading={users.loading}
        error={users.error}
        empty={!users.data?.items.length}
        emptyText={q ? `No drivers match "${q}".` : 'Drivers who register will show up here.'}
        onRetry={users.reload}
      >
        {users.data && (
          <>
            <div className="overflow-x-auto rounded-lg border bg-card">
              <table className="w-full text-sm whitespace-nowrap">
                <thead className="font-mono text-xs text-ink-2 uppercase">
                  <tr className="border-b text-left">
                    <th className="p-4">Username</th>
                    <th className="p-4">Email</th>
                    <th className="p-4">Joined</th>
                    <th className="p-4">Last login</th>
                    <th className="p-4 text-right">Bookings</th>
                  </tr>
                </thead>
                <tbody>
                  {users.data.items.map((u) => (
                    <tr key={u.id} className="border-b last:border-0">
                      <td className="p-4 font-semibold">{u.username}</td>
                      <td className="p-4 text-ink-2">{u.email}</td>
                      <td className="p-4 font-mono">{localTime(u.created_at)}</td>
                      <td className="p-4 font-mono">
                        {u.last_login_at ? localTime(u.last_login_at) : 'Never'}
                      </td>
                      <td className="p-4 text-right font-mono tabular-nums">{u.bookings_count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pager page={users.data.page} pages={users.data.pages} onGo={setPage} />
          </>
        )}
      </ListState>
    </main>
  )
}
