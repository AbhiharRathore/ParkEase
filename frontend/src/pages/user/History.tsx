import { useState } from 'react'
import { Link } from 'react-router'
import BookingTable from '@/components/BookingTable'
import ListState from '@/components/ListState'
import Pager from '@/components/Pager'
import ReceiptDialog from '@/components/receipt/ReceiptDialog'
import { Button, buttonVariants } from '@/components/ui/button'
import { api } from '@/lib/api'
import { notify } from '@/lib/notify'
import type { Mine, Reservation } from '@/lib/types'
import { useLoad } from '@/lib/useLoad'

type Job = { status: 'pending' } | { status: 'done'; csv: string }

export default function History() {
  const [page, setPage] = useState(1)
  const mine = useLoad(() => api<Mine>(`/api/reservations/me?page=${page}`), [page])
  const [receipt, setReceipt] = useState<Reservation | null>(null)
  const [exporting, setExporting] = useState(false)

  // The export runs as a background job, so poll until it is ready.
  async function exportCsv() {
    setExporting(true)
    try {
      const { id } = await api<{ id: string }>('/api/exports', { method: 'POST' })
      let job = await api<Job>(`/api/exports/${id}`)
      while (job.status === 'pending') {
        await new Promise((resolve) => setTimeout(resolve, 1000))
        job = await api<Job>(`/api/exports/${id}`)
      }
      const link = document.createElement('a')
      link.href = URL.createObjectURL(new Blob([job.csv], { type: 'text/csv' }))
      link.download = 'parkease-history.csv'
      link.click()
      URL.revokeObjectURL(link.href)
      notify('Export downloaded')
    } catch (err) {
      notify((err as Error).message, true)
    } finally {
      setExporting(false)
    }
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-6 md:px-6">
      <div className="mb-6 flex flex-wrap items-center gap-4">
        <h1 className="font-display text-3xl font-bold uppercase md:text-4xl">
          Your parking history
        </h1>
        <Button variant="secondary" className="ml-auto" disabled={exporting} onClick={exportCsv}>
          {exporting ? 'Preparing…' : 'Export CSV'}
        </Button>
      </div>
      <ListState
        loading={mine.loading}
        error={mine.error}
        empty={!mine.data?.history.length}
        emptyText={
          <>
            <p className="mb-4 font-display text-2xl font-bold uppercase">No parking yet</p>
            <Link to="/lots" className={buttonVariants()}>
              Find parking
            </Link>
          </>
        }
        onRetry={mine.reload}
      >
        {mine.data && (
          <>
            <BookingTable rows={mine.data.history} onOpen={setReceipt} />
            <Pager page={mine.data.page} pages={mine.data.pages} onGo={setPage} />
          </>
        )}
      </ListState>
      <ReceiptDialog reservation={receipt} onClose={() => setReceipt(null)} />
    </main>
  )
}
