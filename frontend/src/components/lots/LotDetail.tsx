import { useLocation, useNavigate } from 'react-router'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet'
import { useSession } from '@/lib/session'
import type { Lot } from '@/lib/types'

type Props = { lot: Lot; open: boolean; onOpenChange: (open: boolean) => void; onBook: () => void }

// A side panel on wide screens and a bottom sheet on phones.
const side = () =>
  typeof window.matchMedia === 'function' && window.matchMedia('(min-width: 768px)').matches
    ? 'right'
    : 'bottom'

export default function LotDetail({ lot, open, onOpenChange, onBook }: Props) {
  const session = useSession()
  const navigate = useNavigate()
  const { pathname, search } = useLocation()

  // Visitors can look around; booking sends them to log in and then straight back here.
  function book() {
    if (session) onBook()
    else navigate(`/login?next=${encodeURIComponent(pathname + search)}`)
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side={side()} className="gap-6 p-6">
        <p className="font-mono text-xs tracking-[0.12em] text-ink-2 uppercase">
          PIN {lot.pincode} · {lot.address}
        </p>
        <SheetTitle className="text-[28px]">{lot.name}</SheetTitle>
        <div className="flex items-baseline gap-4">
          <span className="font-mono text-[32px] font-semibold tabular-nums">
            ₹{Math.round(lot.price_per_hour)}/hr
          </span>
          {lot.free_spots ? (
            <span className="font-mono text-ink-2 tabular-nums">
              {lot.free_spots} of {lot.max_spots} free
            </span>
          ) : (
            <Badge variant="full">Full</Badge>
          )}
        </div>
        <p className="text-sm text-ink-2">Billed per started hour, with a one hour minimum.</p>
        <Button className="w-full" disabled={!lot.free_spots} onClick={book}>
          Book a bay
        </Button>
      </SheetContent>
    </Sheet>
  )
}
