import { billedHours, elapsed, PLATE, rupees, spotCode } from './format'

const t0 = Date.parse('2026-01-01T00:00:00Z')
const iso = '2026-01-01T00:00:00Z'

test('rupees shows two decimals', () => {
  expect(rupees(40)).toBe('₹40.00')
})

test('elapsed is HH:MM:SS', () => {
  expect(elapsed(iso, t0 + 3723_000)).toBe('01:02:03')
})

test('billing rounds up to the next hour with a one hour minimum', () => {
  expect(billedHours(iso, t0)).toBe(1)
  expect(billedHours(iso, t0 + 3600_000)).toBe(1)
  expect(billedHours(iso, t0 + 3601_000)).toBe(2)
})

test('plate pattern accepts Indian plates only', () => {
  expect(PLATE.test('KA01AB1234')).toBe(true)
  expect(PLATE.test('KA1234')).toBe(false)
})

test('spot codes are zero padded', () => {
  expect(spotCode(7)).toBe('#07')
})
