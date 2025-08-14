import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { api, ApiError } from '@/lib/api'
import { setSession } from '@/lib/session'
import type { Lot, Mine, Reservation } from '@/lib/types'
import Dashboard from './Dashboard'

vi.mock('@/lib/api', async (original) => ({
  ...(await original<typeof import('@/lib/api')>()),
  api: vi.fn(),
}))
vi.mock('qrcode.react', () => ({
  QRCodeSVG: ({ value }: { value: string }) => <div data-testid="qr" data-value={value} />,
}))
vi.mock('@/components/ChartCard', () => ({
  default: ({ title }: { title: string }) => <p>{title}</p>,
}))
const apiMock = vi.mocked(api)

const parked: Reservation = {
  id: 142,
  lot_id: 1,
  lot_name: 'City Centre',
  address: 'MG Road, Bengaluru',
  price_per_hour: 40,
  spot_number: 7,
  vehicle_number: 'KA01AB1234',
  parked_at: new Date(Date.now() - 90 * 60000).toISOString(),
  left_at: null,
  cost: null,
}
const released = { ...parked, left_at: new Date().toISOString(), cost: 80 }
const mine = (current: Reservation | null): Mine => ({
  current,
  history: [],
  page: 1,
  pages: 1,
  total: 0,
})
const summary = (months: string[]) => ({
  total_spent: 0,
  spending_per_month: { labels: months, values: months.map(() => 100) },
  visits_per_lot: { labels: [], values: [] },
})
const lot = (id: number, price: number, free: number): Lot => ({
  id,
  name: `Lot ${id}`,
  address: 'Somewhere, Bengaluru',
  pincode: '560001',
  price_per_hour: price,
  max_spots: 20,
  free_spots: free,
  occupied_spots: 20 - free,
  latitude: 12.97,
  longitude: 77.6,
})

// Answer GETs by path; the release POST is set per test.
function serve(
  current: Reservation | null,
  release?: () => Promise<unknown>,
  months: string[] = [],
) {
  apiMock.mockImplementation(async (path: string, opts?: { method?: string }) => {
    if (opts?.method === 'POST') return release!()
    if (path === '/api/reservations/me') return mine(current)
    if (path === '/api/summary/me') return summary(months)
    if (path === '/api/lots')
      return [lot(1, 60, 5), lot(2, 30, 0), lot(3, 35, 2), lot(4, 45, 9), lot(5, 40, 1)]
    throw new Error(`unexpected ${path}`)
  })
}

const show = () =>
  render(
    <MemoryRouter>
      <Dashboard />
    </MemoryRouter>,
  )

beforeEach(() => setSession({ token: 'secret-token-123', role: 'user', username: 'asha' }))
afterEach(() => {
  apiMock.mockReset()
  setSession(null)
})

test('pass shows the bay, the timer and a QR of the id only', async () => {
  serve(parked)
  show()
  expect(await screen.findByText('Bay 07')).toBeInTheDocument()
  expect(screen.getByText(/01:3\d:\d\d/)).toBeInTheDocument()
  expect(screen.getByTestId('qr')).toHaveAttribute('data-value', 'PE-000142')
  expect(screen.getByText('No. 000142')).toBeInTheDocument()
  expect(document.body.innerHTML).not.toContain('secret-token-123')
})

test('release confirm shows the cost, then opens the receipt', async () => {
  serve(parked, async () => released)
  show()
  await userEvent.click(await screen.findByRole('button', { name: /release bay/i }))
  const confirm = await screen.findByRole('alertdialog')
  expect(within(confirm).getByText(/you'll pay ₹80\.00/i)).toBeInTheDocument()
  await userEvent.click(within(confirm).getByRole('button', { name: /^release$/i }))
  expect(await screen.findByRole('dialog', { name: /receipt/i })).toBeInTheDocument()
})

test('double click on confirm sends one release request', async () => {
  serve(parked, () => new Promise(() => {}))
  show()
  await userEvent.click(await screen.findByRole('button', { name: /release bay/i }))
  const confirm = await screen.findByRole('alertdialog')
  await userEvent.dblClick(within(confirm).getByRole('button', { name: /^release$/i }))
  const posts = apiMock.mock.calls.filter(([, opts]) => opts?.method === 'POST')
  expect(posts).toHaveLength(1)
})

test('release 409 switches to not parked with a message', async () => {
  // The booking was released in another tab: the POST says so, and a reload shows no booking.
  let current: Reservation | null = parked
  apiMock.mockImplementation(async (path: string, opts?: { method?: string }) => {
    if (opts?.method === 'POST') {
      current = null
      throw new ApiError('This booking is already released', 409)
    }
    if (path === '/api/reservations/me') return mine(current)
    if (path === '/api/summary/me') return summary([])
    return [lot(1, 60, 5)]
  })
  show()
  await userEvent.click(await screen.findByRole('button', { name: /release bay/i }))
  await userEvent.click(
    within(await screen.findByRole('alertdialog')).getByRole('button', { name: /^release$/i }),
  )
  expect(await screen.findByText(/you're not parked/i)).toBeInTheDocument()
  expect(screen.getByText(/already released/i)).toBeInTheDocument()
})

test('not parked lists the three cheapest lots with free bays', async () => {
  serve(null)
  show()
  expect(await screen.findByText(/you're not parked/i)).toBeInTheDocument()
  await waitFor(() => expect(screen.getAllByTestId('nearby-lot')).toHaveLength(3))
  expect(screen.getAllByTestId('nearby-lot').map((r) => r.textContent)).toEqual([
    expect.stringContaining('Lot 3'),
    expect.stringContaining('Lot 5'),
    expect.stringContaining('Lot 4'),
  ])
})

test('spending chart is hidden with fewer than two months', async () => {
  serve(null, undefined, ['Nov 2026'])
  show()
  await screen.findByText(/you're not parked/i)
  expect(screen.queryByText(/how much did i spend/i)).not.toBeInTheDocument()
})
