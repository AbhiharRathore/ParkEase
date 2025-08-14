import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { setSession } from '@/lib/session'
import type { Lot } from '@/lib/types'
import LotDetail from './LotDetail'

const lot: Lot = {
  id: 3,
  name: 'Market Square',
  address: 'KR Market, Bengaluru',
  pincode: '560002',
  price_per_hour: 30,
  max_spots: 10,
  free_spots: 4,
  occupied_spots: 6,
  latitude: 12.9647,
  longitude: 77.5772,
}

function setup() {
  const onBook = vi.fn()
  const router = createMemoryRouter(
    [
      {
        path: '/lots',
        element: <LotDetail lot={lot} open onOpenChange={() => {}} onBook={onBook} />,
      },
      { path: '/login', element: <p>log in</p> },
    ],
    { initialEntries: ['/lots?lot=3'] },
  )
  render(<RouterProvider router={router} />)
  return { router, onBook }
}

afterEach(() => setSession(null))

test('shows the price, free bays and the billing rule', () => {
  setup()
  expect(screen.getByText('Market Square')).toBeInTheDocument()
  expect(screen.getByText('₹30/hr')).toBeInTheDocument()
  expect(screen.getByText(/4 of 10 free/i)).toBeInTheDocument()
  expect(screen.getByText(/billed per started hour/i)).toBeInTheDocument()
})

test('logged-out Book goes to login with next', async () => {
  const { router, onBook } = setup()
  await userEvent.click(screen.getByRole('button', { name: /book a bay/i }))
  await waitFor(() =>
    expect(router.state.location.pathname + router.state.location.search).toBe(
      '/login?next=%2Flots%3Flot%3D3',
    ),
  )
  expect(onBook).not.toHaveBeenCalled()
})

test('logged-in Book opens the booking', async () => {
  setSession({ token: 't', role: 'user', username: 'meera' })
  const { onBook } = setup()
  await userEvent.click(screen.getByRole('button', { name: /book a bay/i }))
  expect(onBook).toHaveBeenCalledOnce()
})
