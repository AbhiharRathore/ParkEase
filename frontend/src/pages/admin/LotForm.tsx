import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import FormField from '@/components/FormField'
import LocationPicker from '@/components/lots/LocationPicker'
import { Button, buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { api } from '@/lib/api'
import { notify } from '@/lib/notify'
import type { Lot } from '@/lib/types'

// Two fields per row on wider screens; the address takes a whole row.
const FIELDS = [
  ['name', 'Name', 'text'],
  ['pincode', 'PIN code', 'text'],
  ['address', 'Address', 'text'],
  ['price_per_hour', 'Price per hour (₹)', 'number'],
  ['max_spots', 'Bays', 'number'],
  ['latitude', 'Latitude', 'number'],
  ['longitude', 'Longitude', 'number'],
] as const
type Key = (typeof FIELDS)[number][0]
type Form = Record<Key, string>

const blank = Object.fromEntries(FIELDS.map(([key]) => [key, ''])) as Form

// An empty field must fail, so it cannot slip through as 0.
const inRange = (value: string, max: number) =>
  value.trim() !== '' && Math.abs(Number(value)) <= max

// The same messages the server sends, so the admin sees one wording either way.
function validate(f: Form): Form {
  const bays = Number(f.max_spots)
  return {
    name: f.name.trim().length <= 100 && f.name.trim() ? '' : 'Name must be 1 to 100 characters',
    address:
      f.address.trim().length <= 200 && f.address.trim()
        ? ''
        : 'Address must be 1 to 200 characters',
    pincode: /^\d{6}$/.test(f.pincode.trim()) ? '' : 'PIN code must be exactly 6 digits',
    price_per_hour: Number(f.price_per_hour) > 0 ? '' : 'Price per hour must be above 0',
    max_spots:
      Number.isInteger(bays) && bays >= 1 && bays <= 500
        ? ''
        : 'Number of spots must be between 1 and 500',
    latitude: inRange(f.latitude, 90) ? '' : 'Latitude must be between -90 and 90',
    longitude: inRange(f.longitude, 180) ? '' : 'Longitude must be between -180 and 180',
  }
}

export default function LotForm() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [form, setForm] = useState<Form>(blank)
  const [errors, setErrors] = useState<Form>(blank)
  const [serverError, setServerError] = useState('')
  const [busy, setBusy] = useState(false)
  const point =
    form.latitude && form.longitude
      ? { lat: Number(form.latitude), lng: Number(form.longitude) }
      : null

  useEffect(() => {
    if (!id) return
    api<{ lot: Lot }>(`/api/lots/${id}/spots`).then(
      ({ lot }) =>
        setForm(Object.fromEntries(FIELDS.map(([key]) => [key, String(lot[key] ?? '')])) as Form),
      (err: Error) => setServerError(err.message),
    )
  }, [id])

  async function submit(e: FormEvent) {
    e.preventDefault()
    const found = validate(form)
    setErrors(found)
    if (busy || Object.values(found).some(Boolean)) return
    setBusy(true)
    setServerError('')
    const body = {
      ...form,
      price_per_hour: Number(form.price_per_hour),
      max_spots: Number(form.max_spots),
      latitude: Number(form.latitude),
      longitude: Number(form.longitude),
    }
    try {
      await api(id ? `/api/lots/${id}` : '/api/lots', { method: id ? 'PUT' : 'POST', body })
      notify(id ? 'Lot updated' : 'Lot created')
      navigate('/admin')
    } catch (err) {
      // The form keeps its values, so the admin can fix the one thing the server rejected.
      setServerError((err as Error).message)
      setBusy(false)
    }
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-6 md:px-6">
      <h1 className="mb-6 font-display text-3xl font-bold uppercase md:text-4xl">
        {id ? 'Edit lot' : 'Open a lot'}
      </h1>
      <form
        noValidate
        onSubmit={submit}
        className="grid max-w-[560px] gap-4 rounded-lg border bg-card p-6 md:grid-cols-2"
      >
        {FIELDS.map(([key, label, type]) => (
          <div key={key} className={key === 'address' ? 'md:col-span-2' : ''}>
            <FormField label={label} error={errors[key]}>
              <Input
                type={type}
                step="any"
                aria-invalid={!!errors[key]}
                value={form[key]}
                onChange={(e) => setForm({ ...form, [key]: e.target.value })}
              />
            </FormField>
          </div>
        ))}
        <div className="md:col-span-2">
          <LocationPicker
            value={point}
            onChange={({ lat, lng }) =>
              setForm({ ...form, latitude: lat.toFixed(6), longitude: lng.toFixed(6) })
            }
          />
          <p className="mt-2 text-sm text-ink-2">
            Click the map to place the lot, or drag the pin.
          </p>
        </div>
        {id && (
          <p className="text-sm text-ink-2 md:col-span-2">
            Shrinking removes free bays from the end only.
          </p>
        )}
        {serverError && (
          <p role="alert" className="text-sm text-occupied-ink md:col-span-2">
            {serverError}
          </p>
        )}
        <div className="flex items-center gap-4 md:col-span-2">
          <Button type="submit" disabled={busy}>
            {id ? 'Save changes' : 'Save lot'}
          </Button>
          <Link to="/admin" className={buttonVariants({ variant: 'ghost' })}>
            Cancel
          </Link>
        </div>
      </form>
    </main>
  )
}
