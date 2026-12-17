import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'
import FormField from '@/components/FormField'
import ListState from '@/components/ListState'
import BookDialog from '@/components/lots/BookDialog'
import LotDetail from '@/components/lots/LotDetail'
import LotList from '@/components/lots/LotList'
import LotMap from '@/components/lots/LotMap'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { api } from '@/lib/api'
import { filterLots, sortByDistance, type Point } from '@/lib/lots'
import { notify } from '@/lib/notify'
import type { Lot } from '@/lib/types'
import { useLoad } from '@/lib/useLoad'

const SORTS = [
  ['price', 'Cheapest'],
  ['free', 'Most free'],
  ['near', 'Nearest'],
] as const
type Sort = (typeof SORTS)[number][0]

export default function BrowseLots() {
  const [params, setParams] = useSearchParams()
  const lots = useLoad(() => api<Lot[]>('/api/lots'), [])
  const [sort, setSort] = useState<Sort>('price')
  const [here, setHere] = useState<Point | null>(null)
  const [hoveredId, setHoveredId] = useState<number | null>(null)
  const [showMap, setShowMap] = useState(true)
  const [booking, setBooking] = useState(false)
  const q = params.get('q') ?? ''
  const selected = lots.data?.find((l) => l.id === Number(params.get('lot')))

  // The search and the selected lot live in the URL, so a link or a refresh keeps them.
  function setParam(key: 'q' | 'lot', value: string) {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true })
  }

  // One filtered list feeds both the rows and the map pins.
  const shown = useMemo(() => {
    const found = filterLots(lots.data ?? [], q)
    const rows = here
      ? sortByDistance(found, here)
      : found.map((l) => ({ ...l, distance_km: null }))
    const order = {
      price: (a: Lot, b: Lot) => a.price_per_hour - b.price_per_hour,
      free: (a: Lot, b: Lot) => b.free_spots - a.free_spots,
      near: () => 0,
    }[sort]
    // Full lots sink to the bottom whatever the sort, since nobody can book them.
    return [...rows].sort((a, b) => Number(!a.free_spots) - Number(!b.free_spots) || order(a, b))
  }, [lots.data, q, sort, here])

  function nearMe() {
    const quiet = () => notify('Location is off. Showing all lots.')
    if (!navigator.geolocation) return quiet()
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      setHere({ lat: coords.latitude, lng: coords.longitude })
      setSort('near')
    }, quiet)
  }

  return (
    <main className="flex flex-col md:grid md:h-[calc(100vh-4rem)] md:grid-cols-[2fr_3fr]">
      <section className="overflow-y-auto p-4 md:border-r md:border-line md:p-6">
        <p className="font-mono text-xs tracking-[0.12em] text-ink-2 uppercase">Find parking</p>
        <div className="mb-4 flex items-center">
          <h1 className="font-display text-[32px] leading-none uppercase md:text-[48px]">
            Lots near you
          </h1>
          <Button
            variant="secondary"
            size="sm"
            className="ml-auto md:hidden"
            onClick={() => setShowMap(!showMap)}
          >
            {showMap ? 'List' : 'Map'}
          </Button>
        </div>
        <div className="mb-2 flex items-end gap-2">
          <div className="flex-1">
            <FormField label="Area, lot or PIN code">
              <Input
                type="search"
                maxLength={100}
                value={q}
                onChange={(e) => setParam('q', e.target.value)}
              />
            </FormField>
          </div>
          <Button variant="secondary" onClick={nearMe}>
            Near me
          </Button>
        </div>
        <div role="group" aria-label="Sort lots" className="mb-2 flex items-center gap-4">
          <span className="font-mono text-xs tracking-[0.12em] text-ink-2 uppercase">Sort</span>
          {SORTS.map(([key, text]) => (
            <button
              key={key}
              aria-pressed={sort === key}
              disabled={key === 'near' && !here}
              onClick={() => setSort(key)}
              className="min-h-11 underline-offset-4 decoration-accent decoration-2 aria-pressed:underline disabled:opacity-40"
            >
              {text}
            </button>
          ))}
        </div>
        <ListState loading={lots.loading} error={lots.error} onRetry={lots.reload}>
          {shown.length ? (
            <LotList
              lots={shown}
              hoveredId={hoveredId}
              onHover={setHoveredId}
              onSelect={(id) => setParam('lot', String(id))}
            />
          ) : (
            <div className="rounded-md border border-dashed border-line p-6">
              <p className="mb-2">No lots match '{q}'</p>
              <Button variant="secondary" onClick={() => setParam('q', '')}>
                Clear search
              </Button>
            </div>
          )}
        </ListState>
      </section>

      {showMap && (
        <section className="order-first h-[40vh] md:order-none md:h-auto">
          <LotMap
            lots={shown}
            hoveredId={hoveredId}
            here={here}
            onHover={setHoveredId}
            onSelect={(id) => setParam('lot', String(id))}
          />
        </section>
      )}

      {selected && (
        <>
          <LotDetail
            lot={selected}
            open={!booking}
            onOpenChange={(open) => !open && setParam('lot', '')}
            onBook={() => setBooking(true)}
          />
          <BookDialog
            lot={selected}
            open={booking}
            onOpenChange={setBooking}
            onConflict={lots.reload}
          />
        </>
      )}
    </main>
  )
}
