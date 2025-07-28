import { durationText } from '@/lib/billing'
import { bayNo, localTime, rupees } from '@/lib/format'
import type { Reservation } from '@/lib/types'

type Props = { rows: Reservation[]; onOpen?: (r: Reservation) => void }

// Below 640px the row folds into two lines: the lot with its details underneath, and the cost.
export default function BookingTable({ rows, onOpen }: Props) {
  const cell = 'p-4 font-mono max-sm:hidden'
  return (
    <div className="overflow-x-auto rounded-lg border bg-card">
      <table className="w-full whitespace-nowrap text-sm">
        <thead className="font-mono text-xs uppercase text-ink-2 max-sm:hidden">
          <tr className="border-b text-left">
            <th className="p-4">Date</th>
            <th className="p-4">Lot</th>
            <th className="p-4 text-right">Bay</th>
            <th className="p-4">Vehicle</th>
            <th className="p-4 text-right">Duration</th>
            <th className="p-4 text-right">Cost</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const duration = r.left_at ? durationText(r.parked_at, r.left_at) : '—'
            return (
              <tr
                key={r.id}
                {...(onOpen && {
                  role: 'button',
                  tabIndex: 0,
                  onClick: () => onOpen(r),
                  onKeyDown: (e) => e.key === 'Enter' && onOpen(r),
                })}
                className="border-b last:border-0 hover:bg-paper focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent [&[role=button]]:cursor-pointer"
              >
                <td className={cell}>{localTime(r.parked_at)}</td>
                <td className="p-4 max-sm:whitespace-normal">
                  {r.lot_name}
                  <span className="block font-mono text-xs text-ink-2 sm:hidden">
                    {localTime(r.parked_at)} · Bay {bayNo(r.spot_number)} · {r.vehicle_number} ·{' '}
                    {duration}
                  </span>
                </td>
                <td className={`${cell} text-right`}>{bayNo(r.spot_number)}</td>
                <td className={cell}>{r.vehicle_number}</td>
                <td className={`${cell} text-right`}>{duration}</td>
                <td className="p-4 text-right align-top font-mono tabular-nums sm:align-middle">
                  {r.cost === null ? '—' : rupees(r.cost)}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
