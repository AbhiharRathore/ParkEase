import L from 'leaflet'
import type { Lot } from '@/lib/types'

// The pin only ever contains a number from the API, never user text, so the HTML is safe.
export const pricePin = (lot: Lot, hovered: boolean) =>
  L.divIcon({
    className: ['pin', !lot.free_spots && 'is-full', hovered && 'is-hovered']
      .filter(Boolean)
      .join(' '),
    html: `<span>₹${Math.round(lot.price_per_hour)}</span>`,
    iconSize: undefined,
  })
