import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { api } from '@/lib/api'
import type { Lot } from '@/lib/types'
import SpotGrid from './SpotGrid'

vi.mock('@/lib/api', async (original) => ({
  ...(await original<typeof import('@/lib/api')>()),
  api: vi.fn(),
}))
const apiMock = vi.mocked(api)

const lot: Lot = {
  id: 3,
  name: 'MG Road Metro',
  address: 'MG Road',
  pincode: '560001',
  price_per_hour: 60,
  max_spots: 12,
  free_spots: 11,
  occupied_spots: 1,
  latitude: 12.9756,
  longitude: 77.6066,
}
const spots = Array.from({ length: 12 }, (_, i) => ({
  id: i + 1,
  number: i + 1,
  status: i === 0 ? 'occupied' : 'free',
  username: i === 0 ? 'asha' : null,
  vehicle_number: i === 0 ? 'KA01AB1234' : null,
  parked_at: i === 0 ? new Date(Date.now() - 90 * 60_000).toISOString() : null,
}))

function mockScreen(mobile: boolean) {
  vi.stubGlobal('matchMedia', () => ({
    matches: mobile,
    addEventListener: () => {},
    removeEventListener: () => {},
  }))
}

const show = () =>
  render(
    <MemoryRouter initialEntries={['/admin/lots/3/bays']}>
      <Routes>
        <Route path="/admin/lots/:id/bays" element={<SpotGrid />} />
      </Routes>
    </MemoryRouter>,
  )

beforeEach(() => apiMock.mockResolvedValue({ lot, spots }))
afterEach(() => {
  apiMock.mockReset()
  vi.unstubAllGlobals()
})

test('rows of 10 on desktop and 5 on mobile', async () => {
  mockScreen(false)
  const { unmount } = show()
  expect(await screen.findAllByTestId('bay-row')).toHaveLength(2)
  unmount()
  mockScreen(true)
  show()
  expect(await screen.findAllByTestId('bay-row')).toHaveLength(3)
})

test('occupied bay opens details with cost so far', async () => {
  show()
  await userEvent.click(await screen.findByRole('button', { name: /bay 01, occupied/i }))
  const dialog = await screen.findByRole('dialog')
  expect(dialog).toHaveTextContent('asha')
  expect(dialog).toHaveTextContent('KA01AB1234')
  expect(dialog).toHaveTextContent('₹120.00')
})

test('Enter on a focused occupied bay opens details', async () => {
  show()
  ;(await screen.findByRole('button', { name: /bay 01, occupied/i })).focus()
  await userEvent.keyboard('{Enter}')
  expect(await screen.findByRole('dialog')).toHaveTextContent('asha')
})

test('free bays are not buttons', async () => {
  show()
  await screen.findByText('MG Road Metro')
  expect(screen.getAllByRole('button', { name: /bay/i })).toHaveLength(1)
})
