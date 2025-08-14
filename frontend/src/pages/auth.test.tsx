import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { api, ApiError } from '@/lib/api'
import { getSession, setSession } from '@/lib/session'
import Login from './Login'
import Register from './Register'

vi.mock('@/lib/api', async (original) => ({
  ...(await original<typeof import('@/lib/api')>()),
  api: vi.fn(),
}))
const apiMock = vi.mocked(api)

function renderAt(path: string) {
  const router = createMemoryRouter(
    [
      { path: '/login', element: <Login /> },
      { path: '/register', element: <Register /> },
      { path: '*', element: <p>landed</p> },
    ],
    { initialEntries: [path] },
  )
  render(<RouterProvider router={router} />)
  return router
}

async function fillLogin() {
  await userEvent.type(screen.getByLabelText('Username'), 'asha')
  await userEvent.type(screen.getByLabelText('Password'), 'password123')
}

afterEach(() => {
  apiMock.mockReset()
  setSession(null)
})

test('double click sends one login request', async () => {
  apiMock.mockReturnValue(new Promise(() => {}))
  renderAt('/login')
  await fillLogin()
  const button = screen.getByRole('button', { name: /log in/i })
  await userEvent.dblClick(button)
  expect(apiMock).toHaveBeenCalledOnce()
  expect(screen.getByRole('button', { name: /checking/i })).toBeDisabled()
})

test('wrong password shows the server message', async () => {
  apiMock.mockRejectedValue(new ApiError('Wrong username or password', 401))
  renderAt('/login')
  await fillLogin()
  await userEvent.click(screen.getByRole('button', { name: /log in/i }))
  expect(await screen.findByText('Wrong username or password')).toBeInTheDocument()
})

test('login with ?next=/history navigates there', async () => {
  apiMock.mockResolvedValue({ token: 't', role: 'user', username: 'asha' })
  const router = renderAt('/login?next=/history')
  await fillLogin()
  await userEvent.click(screen.getByRole('button', { name: /log in/i }))
  await waitFor(() => expect(router.state.location.pathname).toBe('/history'))
})

test('a next link to another site is ignored', async () => {
  apiMock.mockResolvedValue({ token: 't', role: 'user', username: 'asha' })
  const router = renderAt('/login?next=//evil.example')
  await fillLogin()
  await userEvent.click(screen.getByRole('button', { name: /log in/i }))
  await waitFor(() => expect(router.state.location.pathname).toBe('/dashboard'))
})

test('empty fields show errors under each field and send nothing', async () => {
  renderAt('/login')
  await userEvent.click(screen.getByRole('button', { name: /log in/i }))
  expect(screen.getByText('Enter your username')).toBeInTheDocument()
  expect(screen.getByText('Enter your password')).toBeInTheDocument()
  expect(apiMock).not.toHaveBeenCalled()
})

test('register success stores the session and goes to /dashboard', async () => {
  apiMock.mockResolvedValue({ token: 't', role: 'user', username: 'meera' })
  const router = renderAt('/register')
  await userEvent.type(screen.getByLabelText('Username'), 'meera')
  await userEvent.type(screen.getByLabelText('Email'), 'meera@example.com')
  await userEvent.type(screen.getByLabelText('Password'), 'password123')
  await userEvent.click(screen.getByRole('button', { name: /create account/i }))
  await waitFor(() => expect(router.state.location.pathname).toBe('/dashboard'))
  expect(getSession()?.username).toBe('meera')
})
