import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { api } from '@/lib/api'
import Users from './Users'

vi.mock('@/lib/api', async (original) => ({
  ...(await original<typeof import('@/lib/api')>()),
  api: vi.fn(),
}))
const apiMock = vi.mocked(api)

const asha = {
  id: 2,
  username: 'asha',
  email: 'asha@example.com',
  role: 'user',
  created_at: '2026-11-01T00:00:00Z',
  last_login_at: null,
  bookings_count: 14,
}
const page = (items: unknown[], n = 1, pages = 1) => ({
  items,
  page: n,
  pages,
  total: items.length,
})

afterEach(() => {
  apiMock.mockReset()
  vi.useRealTimers()
})

test('search waits 300ms and sends one request', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  apiMock.mockResolvedValue(page([asha]))
  render(<Users />)
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
  await user.type(await screen.findByLabelText(/search drivers/i), 'asha')
  const searches = () => apiMock.mock.calls.filter(([path]) => path.includes('q=a'))
  expect(searches()).toHaveLength(0)
  vi.advanceTimersByTime(300)
  await waitFor(() => expect(searches()).toEqual([['/api/users?q=asha&page=1']]))
})

test('shows bookings count', async () => {
  apiMock.mockResolvedValue(page([asha]))
  render(<Users />)
  expect(await screen.findByText('14')).toBeInTheDocument()
})

test('no match shows No drivers match', async () => {
  apiMock.mockResolvedValue(page([]))
  render(<Users />)
  await userEvent.type(screen.getByLabelText(/search drivers/i), 'zz')
  expect(await screen.findByText('No drivers match "zz".')).toBeInTheDocument()
})

test('next page requests page 2', async () => {
  apiMock.mockImplementation(async (path: string) => page([asha], path.endsWith('2') ? 2 : 1, 2))
  render(<Users />)
  await userEvent.click(await screen.findByRole('button', { name: /next/i }))
  await waitFor(() => expect(apiMock).toHaveBeenCalledWith('/api/users?q=&page=2'))
})
