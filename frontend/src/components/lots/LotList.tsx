import { Badge } from '@/components/ui/badge'
import type { Lot } from '@/lib/types'

type Row = Lot & { distance_km: number | null }
type Props = {
  lots: Row[]
  onSelect: (id: number) => void
}

export default function LotList({ lots, onSelect }: Props) {
  return (
    <ul>
      {lots.map((lot) => (
        <li key={lot.id}>
          <button
            onClick={() => onSelect(lot.id)}
            className={`flex min-h-[52px] w-full items-center gap-4 border-b border-line px-3 py-3 text-left hover:bg-card focus-visible:outline-2 focus-visible:outline-accent ${lot.free_spots ? '' : 'text-ink-2'}`}
          >
            <span className="flex-1">
              <strong className="block font-semibold">{lot.name}</strong>
              <span className="text-sm text-ink-2">
                {lot.address} · {lot.pincode}
                {lot.distance_km !== null && ` · ${lot.distance_km.toFixed(1)} km`}
              </span>
            </span>
            <span className="text-right whitespace-nowrap">
              <span className="block font-mono text-lg font-semibold tabular-nums">
                ₹{Math.round(lot.price_per_hour)}/hr
              </span>
              {lot.free_spots ? (
                <span className="font-mono text-sm text-ink-2 tabular-nums">
                  {lot.free_spots} free
                </span>
              ) : (
                <Badge variant="full">Full</Badge>
              )}
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}
