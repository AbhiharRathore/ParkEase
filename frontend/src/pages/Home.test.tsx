import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import { api } from '@/lib/api'
import type { Lot } from '@/lib/types'
import Home from './Home'

vi.mock('@/lib/api', async (original) => ({
  ...(await original<typeof import('@/lib/api')>()),
  api: vi.fn(),
}))
const apiMock = vi.mocked(api)

const lot = (id: number, name: string, max: number, free: number): Lot => ({
  id,
  name,
  address: `${name} Road, Bengaluru`,
  pincode: '560001',
  price_per_hour: 45,
  max_spots: max,
  free_spots: free,
  occupied_spots: max - free,
  latitude: 12.97,
  longitude: 77.6,
})
const LOTS = [
  lot(1, 'City Centre', 20, 7),
  lot(2, 'Railway Station', 40, 18),
  lot(3, 'Market Square', 10, 0),
  lot(4, 'Tech Park', 30, 15),
]

function Where() {
  const { pathname, search } = useLocation()
  return <p data-testid="where">{pathname + search}</p>
}

beforeEach(() =>
  apiMock.mockImplementation(async (path: string) =>
    path === '/api/lots'
      ? LOTS
      : Array.from({ length: 40 }, (_, i) => ({
          number: i + 1,
          status: i < 22 ? 'occupied' : 'free',
        })),
  ),
)

const show = () =>
  render(
    <MemoryRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="*" element={<Where />} />
      </Routes>
    </MemoryRouter>,
  )

test('hero label sums free bays across lots', async () => {
  show()
  expect(await screen.findByText('LIVE · 40 BAYS FREE IN 4 LOTS')).toBeInTheDocument()
})

test('full lot row shows FULL and no Book button', async () => {
  show()
  const row = (await screen.findByText('Market Square')).closest('li')!
  expect(within(row).getByText('FULL')).toBeInTheDocument()
  expect(within(row).queryByRole('link', { name: /book/i })).toBeNull()
})

test('FIND A SPOT goes to /lots with the search', async () => {
  show()
  await userEvent.type(screen.getByLabelText(/area or pin code/i), 'mg')
  await userEvent.click(screen.getAllByRole('button', { name: /find a spot/i })[0])
  expect(screen.getByTestId('where')).toHaveTextContent('/lots?q=mg')
})

test('demo lot is the lot with the most bays', async () => {
  show()
  expect(await screen.findByText(/railway station · 18 of 40 free/i)).toBeInTheDocument()
  expect(apiMock).toHaveBeenCalledWith('/api/lots/2/bays')
})
