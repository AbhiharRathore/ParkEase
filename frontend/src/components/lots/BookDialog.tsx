import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import FormField from '@/components/FormField'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { api, ApiError } from '@/lib/api'
import { bayNo, PLATE } from '@/lib/format'
import { normalizePlate } from '@/lib/lots'
import { notify } from '@/lib/notify'
import type { Lot, Reservation } from '@/lib/types'

type Props = {
  lot: Lot
  open: boolean
  onOpenChange: (open: boolean) => void
  onConflict: () => void
}

// The server's 409 messages, said the way a driver would understand them.
function bookingError(e: ApiError): { text: string; link?: string } {
  if (e.message === 'This lot is full') return { text: 'This lot just filled up' }
  if (e.message === 'You already have an active booking')
    return { text: "You're already parked", link: '/dashboard' }
  return { text: e.message }
}

export default function BookDialog({ lot, open, onOpenChange, onConflict }: Props) {
  const navigate = useNavigate()
  const [plate, setPlate] = useState('')
  const [plateError, setPlateError] = useState('')
  const [error, setError] = useState<{ text: string; link?: string } | null>(null)
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    const vehicle = normalizePlate(plate)
    setPlateError(PLATE.test(vehicle) ? '' : 'Use a number like KA01AB1234')
    if (!PLATE.test(vehicle) || busy) return
    setBusy(true)
    setError(null)
    try {
      const r = await api<Reservation>('/api/reservations', {
        method: 'POST',
        body: { lot_id: lot.id, vehicle_number: vehicle },
      })
      notify(`Bay ${bayNo(r.spot_number)} at ${r.lot_name} is yours`)
      navigate('/dashboard')
    } catch (err) {
      setError(bookingError(err as ApiError))
      if ((err as ApiError).status === 409) onConflict()
      setBusy(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <p className="font-mono text-xs tracking-[0.12em] text-ink-2 uppercase">
          Book at {lot.name}
        </p>
        <DialogTitle>Your vehicle</DialogTitle>
        <form id="book-form" noValidate onSubmit={submit}>
          <FormField label="Vehicle number" error={plateError}>
            <Input
              placeholder="KA01AB1234"
              maxLength={15}
              autoCapitalize="characters"
              aria-invalid={!!plateError}
              value={plate}
              onChange={(e) => setPlate(e.target.value)}
            />
          </FormField>
        </form>
        {error && (
          <p role="alert" className="text-sm text-occupied-ink">
            {error.link ? (
              <Link to={error.link} className="underline underline-offset-4">
                {error.text}
              </Link>
            ) : (
              error.text
            )}
          </p>
        )}
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" form="book-form" disabled={busy}>
            {busy ? 'Booking…' : 'Book'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
