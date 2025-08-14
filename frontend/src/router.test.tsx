import { render, waitFor } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { routes } from './router'
import { setSession } from '@/lib/session'

function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(<RouterProvider router={router} />)
  return router
}

const where = (router: ReturnType<typeof renderAt>) =>
  router.state.location.pathname + router.state.location.search

afterEach(() => setSession(null))

test('user deep link to admin page goes to dashboard', async () => {
  setSession({ token: 't', role: 'user', username: 'asha' })
  const router = renderAt('/admin/lots/3/edit')
  await waitFor(() => expect(where(router)).toBe('/dashboard'))
})

test('logged-out deep link keeps next', async () => {
  const router = renderAt('/admin/lots/3/edit')
  await waitFor(() => expect(where(router)).toBe('/login?next=%2Fadmin%2Flots%2F3%2Fedit'))
})

test('admin visiting /login goes to /admin', async () => {
  setSession({ token: 't', role: 'admin', username: 'admin' })
  const router = renderAt('/login')
  await waitFor(() => expect(where(router)).toBe('/admin'))
})
