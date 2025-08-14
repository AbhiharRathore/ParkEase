import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { api, ApiError } from '@/lib/api'
import type { Lot } from '@/lib/types'
import BookDialog from './BookDialog'

vi.mock('@/lib/api', async (original) => ({
  ...(await original<typeof import('@/lib/api')>()),
  api: vi.fn(),
}))
const apiMock = vi.mocked(api)

const lot: Lot = {
  id: 3,
  name: 'Market Square',
  address: 'KR Market, Bengaluru',
  pincode: '560002',
  price_per_hour: 30,
  max_spots: 10,
  free_spots: 1,
  occupied_spots: 9,
  latitude: 12.9647,
  longitude: 77.5772,
}

function setup() {
  const onConflict = vi.fn()
  const router = createMemoryRouter(
    [
      {
        path: '/lots',
        element: <BookDialog lot={lot} open onOpenChange={() => {}} onConflict={onConflict} />,
      },
      { path: '/dashboard', element: <p>your bay</p> },
    ],
    { initialEntries: ['/lots'] },
  )
  render(<RouterProvider router={router} />)
  return { router, onConflict }
}

async function book(plate: string) {
  await userEvent.type(screen.getByLabelText(/vehicle number/i), plate)
  await userEvent.click(screen.getByRole('button', { name: /book/i }))
}

afterEach(() => apiMock.mockReset())

test('normalizes and submits the plate', async () => {
  apiMock.mockResolvedValue({ spot_number: 7, lot_name: 'Market Square' })
  const { router } = setup()
  await book('ka 01 ab-1234')
  expect(apiMock).toHaveBeenCalledWith('/api/reservations', {
    method: 'POST',
    body: { lot_id: 3, vehicle_number: 'KA01AB1234' },
  })
  await waitFor(() => expect(router.state.location.pathname).toBe('/dashboard'))
})

test('invalid plate shows a field error and sends nothing', async () => {
  setup()
  await book('KA1234')
  expect(screen.getByText(/like KA01AB1234/i)).toBeInTheDocument()
  expect(apiMock).not.toHaveBeenCalled()
})

test('lot full 409 shows filled-up text and calls onConflict', async () => {
  apiMock.mockRejectedValue(new ApiError('This lot is full', 409))
  const { onConflict } = setup()
  await book('KA01AB1234')
  expect(await screen.findByText('This lot just filled up')).toBeInTheDocument()
  expect(onConflict).toHaveBeenCalledOnce()
})

test('already parked 409 links to /dashboard', async () => {
  apiMock.mockRejectedValue(new ApiError('You already have an active booking', 409))
  setup()
  await book('KA01AB1234')
  expect(await screen.findByRole('link', { name: /you're already parked/i })).toHaveAttribute(
    'href',
    '/dashboard',
  )
})
