export const rupees = (amount: number) => `₹${Number(amount).toFixed(2)}`

export const localTime = (iso: string) =>
  new Date(iso).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })

export const bayNo = (n: number) => String(n).padStart(2, '0')

export const spotCode = (n: number) => `#${bayNo(n)}`

export function elapsed(iso: string, now = Date.now()) {
  const seconds = Math.max(0, Math.floor((now - Date.parse(iso)) / 1000))
  return [seconds / 3600, (seconds % 3600) / 60, seconds % 60]
    .map((n) => bayNo(Math.floor(n)))
    .join(':')
}

export const billedHours = (iso: string, now = Date.now()) =>
  Math.max(1, Math.ceil((now - Date.parse(iso)) / 3600000))

export const PLATE = /^[A-Z]{2}\d{1,2}[A-Z]{0,3}\d{4}$/
