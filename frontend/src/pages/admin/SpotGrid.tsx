import { useState } from 'react'
import { useParams } from 'react-router'
import BayRows, { type Bay } from '@/components/bays/BayRows'
import ListState from '@/components/ListState'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { api } from '@/lib/api'
import { costSoFar } from '@/lib/billing'
import { bayNo, elapsed, localTime, rupees } from '@/lib/format'
import type { Lot } from '@/lib/types'
import { useIsMobile } from '@/lib/useIsMobile'
import { useLoad } from '@/lib/useLoad'

type Spot = Bay & {
  id: number
  username: string | null
  vehicle_number: string | null
  parked_at: string | null
}

export default function SpotGrid() {
  const { id } = useParams()
  const grid = useLoad(() => api<{ lot: Lot; spots: Spot[] }>(`/api/lots/${id}/spots`), [id])
  const [picked, setPicked] = useState<Spot | null>(null)
  // Ten bays a row would make each one narrower than a fingertip on a phone.
  const perRow = useIsMobile() ? 5 : 10
  const lot = grid.data?.lot

  return (
    <main className="mx-auto max-w-6xl px-4 py-6 md:px-6">
      <ListState loading={grid.loading} error={grid.error} onRetry={grid.reload}>
        {lot && (
          <>
            <div className="mb-6 flex flex-wrap items-baseline gap-x-6 gap-y-2">
              <h1 className="font-display text-3xl font-bold uppercase md:text-4xl">{lot.name}</h1>
              <span className="font-mono text-sm text-free-ink">{lot.free_spots} free</span>
              <span className="font-mono text-sm text-occupied-ink">
                {lot.occupied_spots} occupied
              </span>
              <span className="font-mono text-sm text-ink-2">{rupees(lot.price_per_hour)}/hr</span>
            </div>
            <div className="max-w-2xl">
              <BayRows
                bays={grid.data!.spots}
                perRow={perRow}
                selectable="occupied"
                onSelect={setPicked}
              />
            </div>
            <p className="mt-6 flex flex-wrap gap-6 font-mono text-xs text-ink-2 uppercase">
              <span className="flex items-center gap-2">
                <span className="h-3 w-6 border-b-4 border-b-free" /> Free
              </span>
              <span className="flex items-center gap-2">
                <span className="h-3 w-6 bg-occupied" /> Occupied: tap for details
              </span>
            </p>
          </>
        )}
      </ListState>

      <Dialog open={!!picked} onOpenChange={(open) => !open && setPicked(null)}>
        {picked && lot && picked.parked_at && (
          <DialogContent>
            <p className="font-mono text-xs text-ink-2 uppercase">
              Bay {bayNo(picked.number)} · occupied
            </p>
            <DialogTitle>{picked.username}</DialogTitle>
            <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 font-mono text-sm">
              <dt className="text-ink-2">Vehicle</dt>
              <dd>{picked.vehicle_number}</dd>
              <dt className="text-ink-2">Time in</dt>
              <dd>{localTime(picked.parked_at)}</dd>
              <dt className="text-ink-2">Time parked</dt>
              <dd>{elapsed(picked.parked_at)}</dd>
              <dt className="text-ink-2">Cost so far</dt>
              <dd>{rupees(costSoFar(lot.price_per_hour, picked.parked_at))}</dd>
            </dl>
          </DialogContent>
        )}
      </Dialog>
    </main>
  )
}
