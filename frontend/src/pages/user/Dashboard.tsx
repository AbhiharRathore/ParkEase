import { useRef, useState } from 'react'
import { Link } from 'react-router'
import BookingTable from '@/components/BookingTable'
import ChartCard from '@/components/ChartCard'
import ListState from '@/components/ListState'
import NotParked from '@/components/pass/NotParked'
import ParkingPass from '@/components/pass/ParkingPass'
import ReceiptDialog from '@/components/receipt/ReceiptDialog'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { api, ApiError } from '@/lib/api'
import { costSoFar } from '@/lib/billing'
import { bayNo, rupees } from '@/lib/format'
import { notify } from '@/lib/notify'
import type { Lot, Mine, Reservation, Series } from '@/lib/types'
import { useLoad } from '@/lib/useLoad'

export default function Dashboard() {
  const mine = useLoad(() => api<Mine>('/api/reservations/me'), [])
  const lots = useLoad(() => api<Lot[]>('/api/lots'), [])
  const summary = useLoad(() => api<{ spending_per_month: Series }>('/api/summary/me'), [])
  const [confirming, setConfirming] = useState(false)
  const [releasing, setReleasing] = useState(false)
  const [receipt, setReceipt] = useState<Reservation | null>(null)
  const [notice, setNotice] = useState('')
  // A ref, not state: a second click in the same tick must see the first one at once.
  const sending = useRef(false)
  const current = mine.data?.current
  const spending = summary.data?.spending_per_month

  async function release() {
    if (!current || sending.current) return
    sending.current = true
    setReleasing(true)
    try {
      setReceipt(
        await api<Reservation>(`/api/reservations/${current.id}/release`, { method: 'POST' }),
      )
    } catch (err) {
      // Released in another tab: show it plainly and fall back to "not parked".
      if ((err as ApiError).status === 409) setNotice((err as Error).message)
      else notify((err as Error).message, true)
    } finally {
      sending.current = false
      setReleasing(false)
      setConfirming(false)
      mine.reload()
      lots.reload()
    }
  }

  return (
    <main className="mx-auto max-w-[1200px] px-4 py-8 md:px-6 lg:px-8">
      <p className="font-mono text-xs tracking-[0.12em] text-ink-2 uppercase">Your parking</p>
      <h1 className="mb-6 font-display text-[32px] leading-none uppercase md:text-[48px]">
        Your bay
      </h1>
      {notice && (
        <p role="status" className="mb-4 border-l-4 border-occupied pl-3 text-sm">
          {notice}
        </p>
      )}

      <ListState loading={mine.loading} error={mine.error} onRetry={mine.reload}>
        {current ? (
          <ParkingPass
            reservation={current}
            releasing={releasing}
            onRelease={() => setConfirming(true)}
          />
        ) : (
          <NotParked lots={lots.data ?? []} />
        )}
      </ListState>

      {spending && spending.labels.length >= 2 && (
        <div className="mb-12">
          <ChartCard type="bar" title="How much did I spend each month?" money {...spending} />
        </div>
      )}

      <div className="mb-4 flex items-center justify-between border-b border-dashed border-line pb-2">
        <h2 className="font-display text-[24px] uppercase md:text-[28px]">Recent parking</h2>
        <Link
          to="/history"
          className="font-mono text-xs tracking-[0.12em] uppercase underline-offset-4 hover:underline"
        >
          View all
        </Link>
      </div>
      <ListState
        loading={mine.loading}
        error={mine.error}
        empty={!mine.data?.history.length}
        emptyText="Your finished parking will show up here."
        onRetry={mine.reload}
      >
        <BookingTable rows={mine.data?.history.slice(0, 5) ?? []} />
      </ListState>

      <AlertDialog open={confirming && !!current} onOpenChange={setConfirming}>
        {current && (
          <AlertDialogContent>
            <AlertDialogTitle>Release bay {bayNo(current.spot_number)}?</AlertDialogTitle>
            <AlertDialogDescription>
              You'll pay {rupees(costSoFar(current.price_per_hour, current.parked_at))}.
            </AlertDialogDescription>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={releasing}>Cancel</AlertDialogCancel>
              <AlertDialogAction disabled={releasing} onClick={release}>
                Release
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        )}
      </AlertDialog>
      <ReceiptDialog reservation={receipt} onClose={() => setReceipt(null)} />
    </main>
  )
}
