import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter, DialogTitle } from '@/components/ui/dialog'
import type { Reservation } from '@/lib/types'
import Receipt from './Receipt'

type Props = { reservation: Reservation | null; onClose: () => void }

export default function ReceiptDialog({ reservation, onClose }: Props) {
  return (
    <Dialog open={!!reservation} onOpenChange={(open) => !open && onClose()}>
      {reservation && (
        <DialogContent aria-label="Receipt" className="bg-paper">
          <DialogTitle className="sr-only">Receipt</DialogTitle>
          <Receipt reservation={reservation} />
          <DialogFooter>
            <Button variant="secondary" onClick={() => window.print()}>
              Print
            </Button>
            <Button onClick={onClose}>Done</Button>
          </DialogFooter>
        </DialogContent>
      )}
    </Dialog>
  )
}
