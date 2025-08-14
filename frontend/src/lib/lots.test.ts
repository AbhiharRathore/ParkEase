import { PLATE } from './format'
import { distanceKm, filterLots, normalizePlate, sortByDistance } from './lots'
import type { Lot } from './types'

const lot = (
  id: number,
  name: string,
  address: string,
  latitude: number | null,
  longitude: number | null,
): Lot => ({
  id,
  name,
  address,
  pincode: `56000${id}`,
  price_per_hour: 45,
  max_spots: 20,
  free_spots: 5,
  occupied_spots: 15,
  latitude,
  longitude,
})

const lots = [
  lot(1, 'City Centre', 'MG Road, Bengaluru', 12.9757, 77.607),
  lot(2, 'Railway Station', 'Gubbi Thotadappa Road, Bengaluru', 12.9781, 77.5697),
  lot(3, 'Market Square', 'KR Market, Bengaluru', 12.9647, 77.5772),
  lot(4, 'Tech Park', 'Whitefield, Bengaluru', 12.9698, 77.75),
]

test('search matches a name or address, ignoring case', () => {
  expect(filterLots(lots, 'mg road').map((l) => l.name)).toEqual(['City Centre'])
  expect(filterLots(lots, '  MARKET ').map((l) => l.name)).toEqual(['Market Square'])
})

test('search matches the start of a PIN code', () => {
  expect(filterLots(lots, '5600').length).toBe(4)
})

test('an empty search returns every lot', () => {
  expect(filterLots(lots, '')).toHaveLength(4)
})

test('regex and SQL characters are matched literally', () => {
  expect(() => filterLots(lots, '(')).not.toThrow()
  expect(filterLots(lots, '%')).toEqual([])
  expect(filterLots(lots, '[')).toEqual([])
})

test('distance between two Bengaluru lots is about 3.4 km', () => {
  const d = distanceKm({ lat: 12.9757, lng: 77.607 }, { lat: 12.9647, lng: 77.5772 })
  expect(d).toBeGreaterThan(3.2)
  expect(d).toBeLessThan(3.7)
})

test('nearest lots come first and lots without coordinates last', () => {
  const origin = { lat: 12.9757, lng: 77.607 }
  const noCoords = lot(9, 'Old Lot', 'Old Road', null, null)
  const sorted = sortByDistance([noCoords, lots[3], lots[0]], origin)
  expect(sorted.map((l) => l.id)).toEqual([1, 4, 9])
  expect(sorted[2].distance_km).toBeNull()
})

test('plates typed with spaces and hyphens are normalised', () => {
  expect(normalizePlate('mp 04 ab-1234')).toBe('MP04AB1234')
  expect(PLATE.test(normalizePlate('mp 04 ab-1234'))).toBe(true)
})
