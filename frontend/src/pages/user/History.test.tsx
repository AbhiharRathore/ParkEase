import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { api } from '@/lib/api'
import type { Mine, Reservation } from '@/lib/types'
import History from './History'

vi.mock('@/lib/api', async (original) => ({
  ...(await original<typeof import('@/lib/api')>()),
  api: vi.fn(),
}))
const apiMock = vi.mocked(api)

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
const page = (n: number, history: Reservation[], pages = 2): Mine => ({
  current: null,
  history,
  page: n,
  pages,
  total: history.length,
})

function serve(routes: Record<string, Mine>) {
  apiMock.mockImplementation(async (path: string) => {
    if (path in routes) return routes[path]
    throw new Error(`unexpected ${path}`)
  })
}

const show = () =>
  render(
    <MemoryRouter>
      <History />
    </MemoryRouter>,
  )

afterEach(() => apiMock.mockReset())

test('clicking a row opens its receipt', async () => {
  serve({ '/api/reservations/me?page=1': page(1, [done], 1) })
  show()
  await userEvent.click(await screen.findByRole('button', { name: /city centre/i }))
  expect(await screen.findByRole('dialog', { name: /receipt/i })).toBeInTheDocument()
  expect(screen.getByText('TOTAL')).toBeInTheDocument()
})

test('Enter on a focused row opens its receipt', async () => {
  serve({ '/api/reservations/me?page=1': page(1, [done], 1) })
  show()
  ;(await screen.findByRole('button', { name: /city centre/i })).focus()
  await userEvent.keyboard('{Enter}')
  expect(await screen.findByRole('dialog', { name: /receipt/i })).toBeInTheDocument()
})

test('next page requests ?page=2', async () => {
  serve({
    '/api/reservations/me?page=1': page(1, [done]),
    '/api/reservations/me?page=2': page(2, [done]),
  })
  show()
  await userEvent.click(await screen.findByRole('button', { name: /next/i }))
  await waitFor(() => expect(apiMock).toHaveBeenCalledWith('/api/reservations/me?page=2'))
})

test('empty history shows No parking yet with Find parking', async () => {
  serve({ '/api/reservations/me?page=1': page(1, [], 0) })
  show()
  expect(await screen.findByText(/no parking yet/i)).toBeInTheDocument()
  expect(screen.getByRole('link', { name: /find parking/i })).toHaveAttribute('href', '/lots')
})
