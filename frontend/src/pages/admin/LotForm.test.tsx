import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { api, ApiError } from '@/lib/api'
import type { Lot } from '@/lib/types'
import LotForm from './LotForm'

vi.mock('@/lib/api', async (original) => ({
  ...(await original<typeof import('@/lib/api')>()),
  api: vi.fn(),
}))
// The real map needs a browser; this stand-in "clicks" a fixed point.
vi.mock('@/components/lots/LocationPicker', () => ({
  default: ({ onChange }: { onChange: (p: { lat: number; lng: number }) => void }) => (
    <button type="button" onClick={() => onChange({ lat: 12.5, lng: 77.25 })}>
      pick on map
    </button>
  ),
}))
const apiMock = vi.mocked(api)

const lot: Lot = {
  id: 3,
  name: 'MG Road Metro',
  address: 'MG Road',
  pincode: '560001',
  price_per_hour: 60,
  max_spots: 40,
  free_spots: 21,
  occupied_spots: 19,
  latitude: 12.9756,
  longitude: 77.6066,
}

function show(path: string) {
  const router = createMemoryRouter(
    [
      { path: '/admin/lots/new', element: <LotForm /> },
      { path: '/admin/lots/:id/edit', element: <LotForm /> },
      { path: '/admin', element: <p>admin home</p> },
    ],
    { initialEntries: [path] },
  )
  render(<RouterProvider router={router} />)
}

async function fillNew() {
  await userEvent.type(screen.getByLabelText('Name'), 'Indiranagar')
  await userEvent.type(screen.getByLabelText('PIN code'), '560038')
  await userEvent.type(screen.getByLabelText('Address'), '100 Feet Road')
  await userEvent.type(screen.getByLabelText(/price/i), '40')
  await userEvent.type(screen.getByLabelText('Bays'), '12')
}

afterEach(() => apiMock.mockReset())

test('picking a point fills latitude and longitude', async () => {
  show('/admin/lots/new')
  await userEvent.click(screen.getByRole('button', { name: /pick on map/i }))
  expect(screen.getByLabelText('Latitude')).toHaveValue(12.5)
  expect(screen.getByLabelText('Longitude')).toHaveValue(77.25)
})

test('PIN must be exactly 6 digits', async () => {
  show('/admin/lots/new')
  await userEvent.type(screen.getByLabelText('PIN code'), '56001')
  await userEvent.click(screen.getByRole('button', { name: /save/i }))
  expect(screen.getByText('PIN code must be exactly 6 digits')).toBeInTheDocument()
  expect(apiMock).not.toHaveBeenCalled()
})

test('shrink 409 shows the server message and keeps the edits', async () => {
  apiMock.mockImplementation(async (_path: string, opts?: { method?: string }) => {
    if (opts?.method === 'PUT')
      throw new ApiError('Cannot shrink: a spot above number 10 is occupied', 409)
    return { lot, spots: [] }
  })
  show('/admin/lots/3/edit')
  const bays = screen.getByLabelText('Bays')
  await waitFor(() => expect(bays).toHaveValue(40))
  await userEvent.clear(bays)
  await userEvent.type(bays, '10')
  await userEvent.click(screen.getByRole('button', { name: /save/i }))
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Cannot shrink: a spot above number 10 is occupied',
  )
  expect(bays).toHaveValue(10)
})

test('save sends latitude and longitude as numbers', async () => {
  apiMock.mockResolvedValue(lot)
  show('/admin/lots/new')
  await fillNew()
  await userEvent.click(screen.getByRole('button', { name: /pick on map/i }))
  await userEvent.click(screen.getByRole('button', { name: /save/i }))
  await waitFor(() =>
    expect(apiMock).toHaveBeenCalledWith('/api/lots', {
      method: 'POST',
      body: expect.objectContaining({ latitude: 12.5, longitude: 77.25, max_spots: 12 }),
    }),
  )
})
