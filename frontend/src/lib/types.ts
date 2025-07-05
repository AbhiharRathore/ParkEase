export type Role = 'admin' | 'user'

export type Session = { token: string; role: Role; username: string }

export type Lot = {
  id: number
  name: string
  address: string
  pincode: string
  price_per_hour: number
  max_spots: number
  free_spots: number
  occupied_spots: number
  latitude: number | null
  longitude: number | null
}

export type Reservation = {
  id: number
  lot_id: number
  lot_name: string
  address: string
  price_per_hour: number
  spot_number: number
  vehicle_number: string
  parked_at: string
  left_at: string | null
  cost: number | null
}

export type User = {
  id: number
  username: string
  email: string
  role: Role
  created_at: string
  last_login_at: string | null
}

export type Page<T> = { items: T[]; page: number; pages: number; total: number }

// GET /api/reservations/me: the active booking plus one page of finished ones.
export type Mine = {
  current: Reservation | null
  history: Reservation[]
  page: number
  pages: number
  total: number
}

export type Series = { labels: string[]; values: number[] }
