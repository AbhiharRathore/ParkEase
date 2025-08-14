import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Reservation } from '@/lib/types'
import Receipt from './Receipt'
import ReceiptDialog from './ReceiptDialog'

const done: Reservation = {
  id: 142,
  lot_id: 1,
  lot_name: 'City Centre',
  address: 'MG Road, Bengaluru',
  price_per_hour: 40,
  spot_number: 7,
  vehicle_number: 'KA01AB1234',
  parked_at: '2026-01-01T10:00:00Z',
  left_at: '2026-01-01T11:05:00Z',
  cost: 80,
}

test('shows hours billed and the rounding rule', () => {
  render(<Receipt reservation={done} />)
  expect(screen.getByText('2 hours')).toBeInTheDocument()
  expect(screen.getByText(/rounded up, minimum 1 hour/i)).toBeInTheDocument()
  expect(screen.getByText('1h 05m')).toBeInTheDocument()
})

test('total is the server cost', () => {
  // A cost the browser would never compute from these times, so only the server's value can match.
  render(<Receipt reservation={{ ...done, cost: 95.5 }} />)
  expect(screen.getByText('₹95.50')).toBeInTheDocument()
})

test('Print calls window.print', async () => {
  const print = vi.spyOn(window, 'print').mockImplementation(() => {})
  render(<ReceiptDialog reservation={done} onClose={() => {}} />)
  await userEvent.click(screen.getByRole('button', { name: /print/i }))
  expect(print).toHaveBeenCalledOnce()
})
