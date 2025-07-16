import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import FormField from '@/components/FormField'
import DemoLot from '@/components/home/DemoLot'
import LiveBoard from '@/components/home/LiveBoard'
import ListState from '@/components/ListState'
import { Button, buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { api } from '@/lib/api'
import { bayNo } from '@/lib/format'
import type { Lot } from '@/lib/types'
import { useLoad } from '@/lib/useLoad'

const STEPS = [
  ['Pick a lot', 'near where you are going.'],
  ['Get the first free bay,', 'held in your name.'],
  ['Release when you leave,', 'pay by the hour.'],
]

export default function Home() {
  const navigate = useNavigate()
  const lots = useLoad(() => api<Lot[]>('/api/lots'), [])
  const [search, setSearch] = useState('')
  const [cardInView, setCardInView] = useState(true)
  const findButton = useRef<HTMLButtonElement>(null)
  const list = lots.data ?? []
  const free = list.reduce((sum, lot) => sum + lot.free_spots, 0)
  const biggest = list.reduce<Lot | undefined>(
    (a, b) => (a && a.max_spots >= b.max_spots ? a : b),
    undefined,
  )

  // The sticky mobile button appears only once the card's own button scrolls away,
  // so there is never more than one primary button on screen.
  useEffect(() => {
    if (!findButton.current || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(([entry]) => setCardInView(entry.isIntersecting))
    observer.observe(findButton.current)
    return () => observer.disconnect()
  }, [])

  function findSpot(e?: FormEvent) {
    e?.preventDefault()
    const q = search.trim()
    navigate(q ? `/lots?q=${encodeURIComponent(q)}` : '/lots')
  }

  return (
    <>
      <section className="bg-asphalt text-card">
        <div className="mx-auto grid max-w-6xl gap-12 px-4 py-12 md:px-6 lg:grid-cols-[7fr_5fr] lg:py-20">
          <div>
            <p className="mb-4 font-mono text-xs text-accent">
              {`LIVE · ${free} BAYS FREE IN ${list.length} LOTS`}
            </p>
            <h1 className="mb-4 font-display text-[48px] leading-[0.95] font-bold uppercase md:text-[88px]">
              Park first.
              <br />
              <span className="text-accent">Pay by the hour.</span>
            </h1>
            <p className="mb-8 text-line">
              Book a bay before you arrive. Pay only for the hours you stay.
            </p>
            <form
              onSubmit={findSpot}
              className="ticket flex flex-col gap-4 p-6 text-ink md:flex-row md:items-end"
            >
              <div className="flex-1">
                <FormField label="Area or PIN code">
                  <Input
                    placeholder="MG Road or 560001"
                    maxLength={100}
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </FormField>
              </div>
              <Button ref={findButton} type="submit">
                Find a spot
              </Button>
            </form>
          </div>
          {biggest && <DemoLot lot={biggest} />}
        </div>
      </section>

      <main className="mx-auto max-w-6xl px-4 py-12 md:px-6">
        <h2 className="mb-4 font-display text-3xl font-bold uppercase">Live board</h2>
        <ListState
          loading={lots.loading}
          error={lots.error}
          empty={!list.length}
          emptyText="No lots are open right now."
          onRetry={lots.reload}
        >
          <LiveBoard lots={list} />
        </ListState>
        <Link
          to="/lots"
          className="mt-2 inline-flex min-h-11 items-center underline-offset-4 hover:underline"
        >
          See all lots on the map
        </Link>

        <h2 className="mt-12 mb-6 font-display text-3xl font-bold uppercase">How it works</h2>
        {/* The dashed lane line runs behind the step numbers on wider screens. */}
        <ol className="relative mb-12 grid gap-6 md:grid-cols-3 md:before:absolute md:before:inset-x-0 md:before:top-6 md:before:border-t-2 md:before:border-dashed md:before:border-line">
          {STEPS.map(([first, second], i) => (
            <li key={first} className="relative">
              <span className="mb-3 inline-block bg-paper pr-3 font-mono text-4xl font-semibold text-ink-2">
                {bayNo(i + 1)}
              </span>
              <p>
                {first} <span className="text-ink-2">{second}</span>
              </p>
            </li>
          ))}
        </ol>

        <section className="flex flex-wrap items-center justify-between gap-4 border-y border-line py-6">
          <span>Run a parking lot? See every bay live.</span>
          <Link to="/login" className={buttonVariants({ variant: 'secondary' })}>
            Admin login
          </Link>
        </section>
      </main>

      <footer className="mx-auto flex max-w-6xl justify-between border-t border-dashed border-ink-2 px-4 pt-6 pb-24 font-mono text-xs uppercase md:px-6 md:pb-6">
        <span>© 2026 ParkEase</span>
        <a href="https://github.com/" className="underline-offset-4 hover:underline">
          GitHub
        </a>
      </footer>

      {!cardInView && (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t bg-card p-4 md:hidden">
          <Button className="w-full" onClick={() => findSpot()}>
            Find a spot
          </Button>
        </div>
      )}
    </>
  )
}
