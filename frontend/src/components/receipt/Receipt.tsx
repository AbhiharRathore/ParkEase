import { durationText, reservationNo } from '@/lib/billing'
import { bayNo, billedHours, localTime, rupees } from '@/lib/format'
import type { Reservation } from '@/lib/types'

// A thermal printout for a finished booking. The total is always the server's cost.
export default function Receipt({ reservation: r }: { reservation: Reservation }) {
  const hours = billedHours(r.parked_at, Date.parse(r.left_at!))
  const rows = [
    ['Time in', localTime(r.parked_at)],
    ['Time out', localTime(r.left_at!)],
    ['Duration', durationText(r.parked_at, r.left_at!)],
    ['Hours billed', `${hours} hour${hours === 1 ? '' : 's'}`],
    ['Rate', `${rupees(r.price_per_hour)}/hr`],
  ]

  return (
    <div
      data-print-root
      className="receipt mx-auto w-full max-w-[360px] bg-card px-6 pt-6 pb-8 font-mono text-sm"
    >
      <p className="text-center text-lg font-semibold tracking-[0.2em]">PARKEASE</p>
      <p className="mb-4 text-center text-xs text-ink-2">{reservationNo(r.id)}</p>
      <hr className="border-dashed border-ink" />
      <p className="mt-4 font-semibold">{r.lot_name}</p>
      <p className="mb-4 text-xs text-ink-2">{r.address}</p>
      <p className="mb-4 flex justify-between">
        <span>Bay {bayNo(r.spot_number)}</span>
        <span>{r.vehicle_number}</span>
      </p>
      <hr className="border-dashed border-ink" />
      <dl className="my-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
        {rows.map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="text-ink-2">{label}</dt>
            <dd className="text-right tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="mb-4 text-xs text-ink-2">
        Billed per started hour: rounded up, minimum 1 hour.
      </p>
      <hr className="border-dashed border-ink" />
      <p className="mt-4 flex justify-between text-lg font-semibold">
        <span>TOTAL</span>
        <span className="tabular-nums">{rupees(r.cost ?? 0)}</span>
      </p>
    </div>
  )
}
