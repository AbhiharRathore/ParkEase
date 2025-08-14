import { api, ApiError, browser } from './api'
import { getSession, setSession } from './session'

const fetchMock = vi.fn()

function reply(status: number, body?: unknown, contentType = 'application/json') {
  const text = typeof body === 'string' ? body : JSON.stringify(body)
  fetchMock.mockResolvedValueOnce(
    new Response(status === 204 ? null : text, {
      status,
      headers: { 'Content-Type': contentType },
    }),
  )
}

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock)
  setSession({ token: 't', role: 'admin', username: 'admin' })
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  fetchMock.mockReset()
  localStorage.clear()
})

test('sends the bearer token', async () => {
  reply(200, { ok: true })
  await api('/api/lots')
  expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe('Bearer t')
})

test('204 returns null', async () => {
  reply(204)
  expect(await api('/api/lots/1', { method: 'DELETE' })).toBeNull()
})

test('409 throws ApiError with server text', async () => {
  reply(409, { error: 'This lot is full' })
  const error = (await api('/api/reservations', { method: 'POST' }).catch((e) => e)) as ApiError
  expect(error).toBeInstanceOf(ApiError)
  expect(error.status).toBe(409)
  expect(error.message).toBe('This lot is full')
})

test('HTML 502 throws Request failed (502)', async () => {
  reply(502, '<html>Bad gateway</html>', 'text/html')
  await expect(api('/api/lots')).rejects.toThrow('Request failed (502)')
})

test('401 with a session logs out and redirects with next', async () => {
  const go = vi.spyOn(browser, 'go').mockImplementation(() => {})
  window.history.pushState({}, '', '/admin')
  reply(401, { error: 'Token has expired' })
  await api('/api/users').catch(() => {})
  expect(getSession()).toBeNull()
  expect(go).toHaveBeenCalledWith('/login?next=%2Fadmin')
})
