import { bayNo, billedHours } from './format'

// The same rule as the server's calculate_cost: hours rounded up, one hour minimum.
export const costSoFar = (pricePerHour: number, parkedAtIso: string, now = Date.now()) =>
  pricePerHour * billedHours(parkedAtIso, now)

const sixDigits = (id: number) => String(id).padStart(6, '0')

export const reservationNo = (id: number) => `No. ${sixDigits(id)}`

// The QR code carries only this number, never a token or anything personal.
export const qrValue = (id: number) => `PE-${sixDigits(id)}`

export function durationText(fromIso: string, toIso: string) {
  const minutes = Math.round((Date.parse(toIso) - Date.parse(fromIso)) / 60000)
  return `${Math.floor(minutes / 60)}h ${bayNo(minutes % 60)}m`
}
