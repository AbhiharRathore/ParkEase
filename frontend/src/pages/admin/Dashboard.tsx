import { useState } from 'react'
import { Link } from 'react-router'
import MiniBayStrip from '@/components/bays/MiniBayStrip'
import ChartCard from '@/components/ChartCard'
import ListState from '@/components/ListState'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button, buttonVariants } from '@/components/ui/button'
import { api } from '@/lib/api'
import { rupees } from '@/lib/format'
import { notify } from '@/lib/notify'
import type { Lot } from '@/lib/types'
import { useLoad } from '@/lib/useLoad'

type Summary = {
  total_spots: number
  occupied: number
  revenue_today: number
  revenue_this_month: number
  lot_revenue_month: { lot_id: number; name: string; revenue: number }[]
}

const small = buttonVariants({ variant: 'secondary', size: 'sm' })

export default function Dashboard() {
  const summary = useLoad(() => api<Summary>('/api/summary/admin'), [])
  const lots = useLoad(() => api<Lot[]>('/api/lots'), [])
  const [deleting, setDeleting] = useState<Lot | null>(null)
  const [deleteError, setDeleteError] = useState('')
  const s = summary.data
  const earned = s?.lot_revenue_month.filter((row) => row.revenue > 0) ?? []
  const revenueOf = (id: number) =>
    s?.lot_revenue_month.find((row) => row.lot_id === id)?.revenue ?? 0

  // The dialog stays open on a 409 so the reason is shown next to the lot.
  async function remove() {
    if (!deleting) return
    try {
      await api(`/api/lots/${deleting.id}`, { method: 'DELETE' })
      notify(`${deleting.name} deleted`)
      setDeleting(null)
      lots.reload()
      summary.reload()
    } catch (err) {
      setDeleteError((err as Error).message)
    }
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-6 md:px-6">
      <div className="mb-2 flex flex-wrap items-center gap-4">
        <h1 className="font-display text-3xl font-bold uppercase md:text-4xl">
          Today at your lots
        </h1>
        <Link to="/admin/lots/new" className={buttonVariants({ className: 'ml-auto' })}>
          New lot
        </Link>
      </div>
      {s && (
        <p className="mb-8 font-mono text-sm text-ink-2">
          {`${s.occupied} of ${s.total_spots} bays taken · ${rupees(s.revenue_today)} today · ${rupees(s.revenue_this_month)} this month`}
        </p>
      )}

      <ListState
        loading={lots.loading}
        error={lots.error}
        empty={!lots.data?.length}
        emptyText="Create the first lot to start taking bookings."
        onRetry={lots.reload}
      >
        <div className="mb-8 overflow-x-auto rounded-lg border bg-card">
          <table className="w-full text-sm whitespace-nowrap">
            <thead className="font-mono text-xs text-ink-2 uppercase">
              <tr className="border-b text-left">
                <th className="p-4">Lot</th>
                <th className="p-4 max-md:hidden">Bays</th>
                <th className="p-4 text-right max-md:hidden">Price</th>
                <th className="p-4 text-right">Free</th>
                <th className="p-4 text-right">This month</th>
                <th className="p-4" />
              </tr>
            </thead>
            <tbody>
              {lots.data?.map((lot) => (
                <tr key={lot.id} className="border-b last:border-0">
                  <td className="p-4">
                    <span className="block font-semibold">{lot.name}</span>
                    <span className="text-ink-2">{lot.address.split(',')[0]}</span>
                  </td>
                  <td className="p-4 max-md:hidden">
                    <MiniBayStrip total={lot.max_spots} occupied={lot.occupied_spots} />
                  </td>
                  <td className="p-4 text-right font-mono max-md:hidden">
                    {rupees(lot.price_per_hour)}/hr
                  </td>
                  <td className="p-4 text-right font-mono">
                    {lot.free_spots} of {lot.max_spots} free
                  </td>
                  <td className="p-4 text-right font-mono">{rupees(revenueOf(lot.id))}</td>
                  <td className="flex justify-end gap-2 p-4">
                    <Link to={`/admin/lots/${lot.id}/edit`} className={small}>
                      Edit
                    </Link>
                    <Link to={`/admin/lots/${lot.id}/bays`} className={small}>
                      View bays
                    </Link>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => {
                        setDeleting(lot)
                        setDeleteError('')
                      }}
                    >
                      Delete
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ListState>

      {earned.length ? (
        <ChartCard
          type="bar"
          title="Which lot earns most this month?"
          money
          labels={earned.map((row) => row.name)}
          values={earned.map((row) => row.revenue)}
        />
      ) : (
        <div className="rounded-lg border bg-card p-6">
          <p className="mb-4 font-mono text-xs text-ink-2 uppercase">
            Which lot earns most this month?
          </p>
          <p className="rounded-md border border-dashed p-6">
            This chart fills in after the first finished booking.
          </p>
        </div>
      )}

      <AlertDialog open={!!deleting} onOpenChange={(open) => !open && setDeleting(null)}>
        {deleting && (
          <AlertDialogContent>
            <AlertDialogTitle>Delete {deleting.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes the lot, its {deleting.max_spots} bays and their booking history. It
              cannot be undone.
            </AlertDialogDescription>
            {deleteError && (
              <p role="alert" className="text-sm text-occupied-ink">
                {deleteError}
              </p>
            )}
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction variant="danger" onClick={remove}>
                Delete lot
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        )}
      </AlertDialog>
    </main>
  )
}
