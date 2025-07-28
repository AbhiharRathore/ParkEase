import { Link } from 'react-router'
import { buttonVariants } from '@/components/ui/button'
import type { Lot } from '@/lib/types'

export default function NotParked({ lots }: { lots: Lot[] }) {
  const cheapest = lots
    .filter((l) => l.free_spots > 0)
    .sort((a, b) => a.price_per_hour - b.price_per_hour)
    .slice(0, 3)

  return (
    <section className="mb-12 grid gap-6 rounded-lg border border-line bg-card p-6 lg:grid-cols-[5fr_7fr]">
      <div>
        <h2 className="mb-2 font-display text-[28px] uppercase">You're not parked</h2>
        <p className="mb-6 text-ink-2">Pick a lot and you get the first free bay.</p>
        <Link to="/lots" className={buttonVariants()}>
          Find parking
        </Link>
      </div>
      <ul>
        {cheapest.map((lot) => (
          <li key={lot.id} data-testid="nearby-lot">
            <Link
              to={`/lots?lot=${lot.id}`}
              className="flex min-h-[52px] items-center gap-4 border-b border-line px-2 hover:bg-paper"
            >
              <span className="flex-1">{lot.name}</span>
              <span className="font-mono text-sm text-ink-2 tabular-nums">
                {lot.free_spots} free
              </span>
              <span className="font-mono font-semibold tabular-nums">
                ₹{Math.round(lot.price_per_hour)}/hr
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
