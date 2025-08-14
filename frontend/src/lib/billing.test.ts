import { costSoFar, durationText, qrValue, reservationNo } from './billing'
import { elapsed } from './format'

const t0 = Date.parse('2026-01-01T00:00:00Z')
const iso = '2026-01-01T00:00:00Z'

test('cost so far uses the server rule: rounded up, minimum one hour', () => {
  expect(costSoFar(40, iso, t0 + 3600_000)).toBe(40)
  expect(costSoFar(40, iso, t0 + 3601_000)).toBe(80)
})

test('a phone clock behind the server never gives a negative cost or time', () => {
  expect(costSoFar(40, iso, t0 - 60_000)).toBe(40)
  expect(elapsed(iso, t0 - 60_000)).toBe('00:00:00')
})

test('long stays show every hour', () => {
  expect(elapsed(iso, t0 + (123 * 3600 + 4 * 60 + 5) * 1000)).toBe('123:04:05')
})

test('reservation numbers and QR values are six digits', () => {
  expect(reservationNo(142)).toBe('No. 000142')
  expect(qrValue(142)).toBe('PE-000142')
})

test('duration text is hours and minutes', () => {
  expect(durationText(iso, '2026-01-01T01:05:00Z')).toBe('1h 05m')
})
