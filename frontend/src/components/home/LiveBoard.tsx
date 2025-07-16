import { Link } from 'react-router'
import MiniBayStrip from '@/components/bays/MiniBayStrip'
import { buttonVariants } from '@/components/ui/button'
import { bayNo, rupees } from '@/lib/format'
import type { Lot } from '@/lib/types'

// A departures-board list of lots. Below 768px it drops the area and price.
export default function LiveBoard({ lots }: { lots: Lot[] }) {
  return (
    <ul className="rounded-md bg-asphalt text-card">
      {lots.map((lot) => (
        <li
          key={lot.id}
          className="flex min-h-16 items-center gap-4 border-b border-asphalt-2 px-4 last:border-0"
        >
          <span className="flex-1 font-semibold">{lot.name}</span>
          <span className="hidden flex-1 text-sm text-line md:inline">
            {lot.address.split(',')[0]}
          </span>
          <span className="hidden font-mono text-sm text-line md:inline">
            {rupees(lot.price_per_hour)}/hr
          </span>
          <MiniBayStrip total={lot.max_spots} occupied={lot.occupied_spots} />
          <span
            className={`w-10 text-right font-mono whitespace-nowrap sm:w-20 ${lot.free_spots ? 'text-accent' : 'text-line'}`}
          >
            {lot.free_spots ? (
              <>
                {bayNo(lot.free_spots)}
                <span className="max-sm:sr-only"> FREE</span>
              </>
            ) : (
              'FULL'
            )}
          </span>
          <span className="flex w-16 justify-end">
            {lot.free_spots > 0 && (
              <Link
                to={`/lots?lot=${lot.id}`}
                className={buttonVariants({ variant: 'secondary', size: 'sm' })}
              >
                Book
              </Link>
            )}
          </span>
        </li>
      ))}
    </ul>
  )
}
