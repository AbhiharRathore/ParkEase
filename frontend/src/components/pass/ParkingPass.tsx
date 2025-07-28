import { useEffect, useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { costSoFar, qrValue, reservationNo } from '@/lib/billing'
import { bayNo, elapsed, localTime, rupees } from '@/lib/format'
import type { Reservation } from '@/lib/types'

type Props = { reservation: Reservation; onRelease: () => void; releasing: boolean }

export default function ParkingPass({ reservation: r, onRelease, releasing }: Props) {
  // The timer ticks inside the pass, so only the pass re-renders each second.
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])

  return (
    <section className="ticket mb-12 grid md:grid-cols-[1fr_auto]">
      <div className="p-6">
        <div className="mb-2 flex items-center gap-4">
          <Badge variant="parked">Parked</Badge>
          <span className="font-mono text-xs tracking-[0.12em] text-ink-2 uppercase">
            {r.address}
          </span>
        </div>
        <h2 className="font-display text-[24px] uppercase md:text-[28px]">{r.lot_name}</h2>
        <p className="my-4 font-mono text-[72px] leading-[0.9] font-semibold whitespace-nowrap uppercase tabular-nums md:text-[120px]">
          Bay {bayNo(r.spot_number)}
        </p>
        <dl className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-4">
          {[
            ['Vehicle', r.vehicle_number],
            ['Time in', localTime(r.parked_at)],
            ['Time parked', elapsed(r.parked_at, now)],
            ['Cost so far', rupees(costSoFar(r.price_per_hour, r.parked_at, now))],
          ].map(([label, value]) => (
            <div key={label}>
              <dt className="border-b border-line pb-1 font-mono text-xs tracking-[0.12em] text-ink-2 uppercase">
                {label}
              </dt>
              <dd className="mt-2 font-mono text-lg font-semibold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
        <Button className="w-full md:w-auto" disabled={releasing} onClick={onRelease}>
          Release bay
        </Button>
      </div>
      {/* The stub: the QR holds only the reservation number, never a token. */}
      <div className="flex items-center gap-4 border-t border-dashed border-ink p-6 md:flex-col md:justify-center md:border-t-0 md:border-l">
        <QRCodeSVG value={qrValue(r.id)} size={112} bgColor="transparent" />
        <p className="font-mono text-sm tabular-nums">{reservationNo(r.id)}</p>
      </div>
    </section>
  )
}
