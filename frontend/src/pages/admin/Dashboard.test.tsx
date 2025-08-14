import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { api, ApiError } from '@/lib/api'
import { barColors } from '@/lib/theme'
import type { Lot } from '@/lib/types'
import Dashboard from './Dashboard'

vi.mock('@/lib/api', async (original) => ({
  ...(await original<typeof import('@/lib/api')>()),
  api: vi.fn(),
}))
vi.mock('@/components/ChartCard', () => ({ default: () => <p>bar chart</p> }))
const apiMock = vi.mocked(api)

const lot: Lot = {
  id: 3,
  name: 'MG Road Metro',
  address: 'MG Road, Bengaluru',
  pincode: '560001',
  price_per_hour: 60,
  max_spots: 40,
  free_spots: 21,
  occupied_spots: 19,
  latitude: 12.9756,
  longitude: 77.6066,
}
const empty = {
  total_lots: 0,
  total_spots: 0,
  occupied: 0,
  free: 0,
  revenue_today: 0,
  revenue_this_month: 0,
  lot_revenue_month: [],
}

function serve(routes: Record<string, unknown>) {
  apiMock.mockImplementation(async (path: string, opts?: { method?: string }) => {
    const key = opts?.method ? `${opts.method} ${path}` : path
    const answer = routes[key]
    if (answer instanceof Error) throw answer
    if (key in routes) return answer
    throw new Error(`unexpected ${key}`)
  })
}

const show = () =>
  render(
    <MemoryRouter>
      <Dashboard />
    </MemoryRouter>,
  )

afterEach(() => apiMock.mockReset())

test('summary line with no data', async () => {
  serve({ '/api/summary/admin': empty, '/api/lots': [] })
  show()
  expect(
    await screen.findByText('0 of 0 bays taken · ₹0.00 today · ₹0.00 this month'),
  ).toBeInTheDocument()
  expect(screen.getByText(/fills in after the first finished booking/i)).toBeInTheDocument()
  expect(screen.queryByText('bar chart')).toBeNull()
})

test('summary is one line, not stat cards', async () => {
  serve({
    '/api/summary/admin': { ...empty, total_spots: 40, occupied: 19, revenue_today: 120 },
    '/api/lots': [lot],
  })
  show()
  const line = await screen.findByText(/bays taken/)
  expect(line).toHaveTextContent('19 of 40 bays taken · ₹120.00 today · ₹0.00 this month')
})

test('delete 409 shows the message in the dialog and keeps the row', async () => {
  serve({
    '/api/summary/admin': empty,
    '/api/lots': [lot],
    'DELETE /api/lots/3': new ApiError('Cannot delete a lot while cars are parked in it', 409),
  })
  show()
  await userEvent.click(await screen.findByRole('button', { name: /delete/i }))
  const dialog = await screen.findByRole('alertdialog')
  await userEvent.click(within(dialog).getByRole('button', { name: /delete lot/i }))
  expect(await within(dialog).findByText(/cars are parked/i)).toBeInTheDocument()
  await waitFor(() => expect(screen.getAllByText('MG Road Metro').length).toBeGreaterThan(0))
})

test('only the top-earning lot bar uses the accent colour', () => {
  expect(barColors([300, 1200, 0])).toEqual(['--color-ink-2', '--color-accent', '--color-ink-2'])
})
