import type { Lot } from './types'

export type Point = { lat: number; lng: number }

export const pointOf = (lot: Lot): Point | null =>
  lot.latitude === null || lot.longitude === null ? null : { lat: lot.latitude, lng: lot.longitude }

// Plain string matching, never a RegExp built from what the user typed, so "(" or "%" is just text.
export function filterLots(lots: Lot[], q: string) {
  const term = q.trim().toLowerCase()
  return lots.filter(
    (l) =>
      l.name.toLowerCase().includes(term) ||
      l.address.toLowerCase().includes(term) ||
      l.pincode.startsWith(term),
  )
}

// Straight-line distance (haversine): good enough to rank nearby lots.
export function distanceKm(a: Point, b: Point) {
  const rad = (deg: number) => (deg * Math.PI) / 180
  const h =
    Math.sin(rad(b.lat - a.lat) / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2
  return 2 * 6371 * Math.asin(Math.sqrt(h))
}

// Nearest first; lots without coordinates go last.
export function sortByDistance(lots: Lot[], from: Point) {
  return lots
    .map((l) => {
      const point = pointOf(l)
      return { ...l, distance_km: point ? distanceKm(from, point) : null }
    })
    .sort((a, b) => (a.distance_km ?? Infinity) - (b.distance_km ?? Infinity))
}

export const normalizePlate = (input: string) => input.toUpperCase().replace(/[\s-]/g, '')
