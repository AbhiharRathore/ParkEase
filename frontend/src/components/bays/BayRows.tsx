import { bayNo } from '@/lib/format'

export type Bay = { number: number; status: 'free' | 'occupied' }

type Props<T extends Bay> = {
  bays: T[]
  perRow: number
  onSelect?: (bay: T) => void
  // Which bays are buttons when onSelect is set: free ones (booking) or occupied ones (admin details).
  selectable?: Bay['status']
}

// Painted bays in rows. Rows pair up across a dashed lane, and pairs are spaced apart.
export default function BayRows<T extends Bay>({
  bays,
  perRow,
  onSelect,
  selectable = 'free',
}: Props<T>) {
  const rows = Array.from({ length: Math.ceil(bays.length / perRow) }, (_, r) =>
    bays.slice(r * perRow, (r + 1) * perRow),
  )
  return (
    <div>
      {rows.map((row, r) => (
        <div key={r} className={r && r % 2 === 0 ? 'mt-6' : ''}>
          {r % 2 === 1 && <hr className="my-2 border-dashed border-current opacity-40" />}
          <div
            data-testid="bay-row"
            className="grid"
            style={{ gridTemplateColumns: `repeat(${perRow}, minmax(0, 1fr))` }}
          >
            {row.map((bay) => {
              const className = `flex h-14 items-end justify-center border-x border-line pb-1 font-mono text-xs font-semibold tabular-nums -ml-px ${
                bay.status === 'free'
                  ? 'border-b-4 border-b-free'
                  : 'border-b-4 border-b-occupied bg-occupied text-card'
              }`
              const label = (
                <>
                  <span className="sr-only">Bay </span>
                  {bayNo(bay.number)}
                  <span className="sr-only">, {bay.status}</span>
                </>
              )
              return onSelect && bay.status === selectable ? (
                <button
                  key={bay.number}
                  aria-label={`Bay ${bayNo(bay.number)}, ${bay.status}`}
                  onClick={() => onSelect(bay)}
                  className={`${className} cursor-pointer hover:bg-accent hover:text-ink focus-visible:outline-2 focus-visible:outline-accent`}
                >
                  {label}
                </button>
              ) : (
                <div key={bay.number} className={className}>
                  {label}
                </div>
              )
            })}
          </div>
        </div>
      ))}
    </div>
  )
}
