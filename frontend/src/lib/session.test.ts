import { getSession, homeFor, setSession } from './session'

const asha = { token: 't', role: 'user' as const, username: 'asha' }

afterEach(() => {
  vi.restoreAllMocks()
  localStorage.clear()
})

test('round trips a session', () => {
  setSession(asha)
  expect(getSession()).toEqual(asha)
})

test('clearing the session logs out', () => {
  setSession(asha)
  setSession(null)
  expect(getSession()).toBeNull()
})

test('blocked storage reads as logged out', () => {
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
    throw new Error('denied')
  })
  expect(getSession()).toBeNull()
})

test('blocked storage does not crash on save', () => {
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('denied')
  })
  expect(() => setSession(asha)).not.toThrow()
})

test('each role has its own home', () => {
  expect(homeFor('admin')).toBe('/admin')
  expect(homeFor('user')).toBe('/dashboard')
})
