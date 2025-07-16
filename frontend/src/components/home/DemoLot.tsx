import { useNavigate } from 'react-router'
import BayRows, { type Bay } from '@/components/bays/BayRows'
import { api } from '@/lib/api'
import { useSession } from '@/lib/session'
import type { Lot } from '@/lib/types'
import { useIsMobile } from '@/lib/useIsMobile'
import { useLoad } from '@/lib/useLoad'

// The biggest lot, drawn live from the public bays endpoint. Only the first 20 bays fit the hero.
export default function DemoLot({ lot }: { lot: Lot }) {
  const navigate = useNavigate()
  const session = useSession()
  const perRow = useIsMobile() ? 5 : 10
  const bays = useLoad(() => api<Bay[]>(`/api/lots/${lot.id}/bays`), [lot.id])
  // Bays fill lowest number first, so show a window of 20 that starts just before the first free bay.
  const all = bays.data ?? []
  const firstFree = all.findIndex((bay) => bay.status === 'free')
  const start = Math.max(0, Math.min(firstFree - perRow, all.length - 20))

  return (
    <div>
      <p className="mb-4 font-mono text-xs uppercase text-line">
        {lot.name} · {lot.free_spots} of {lot.max_spots} free
      </p>
      <BayRows
        bays={all.slice(start, start + 20)}
        perRow={perRow}
        onSelect={() => navigate(session ? `/lots?lot=${lot.id}` : '/register')}
      />
      <p className="mt-4 text-sm text-line">Tap a free bay to try it.</p>
    </div>
  )
}
