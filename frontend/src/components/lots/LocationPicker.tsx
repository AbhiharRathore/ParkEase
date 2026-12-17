import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { MapContainer, Marker, TileLayer, useMapEvents } from 'react-leaflet'
import type { Point } from '@/lib/lots'

const START: Point = { lat: 12.9716, lng: 77.5946 }
const pin = L.divIcon({
  className: 'pin is-hovered',
  html: '<span>LOT</span>',
  iconSize: undefined,
})

function ClickToPick({ onChange }: { onChange: (p: Point) => void }) {
  useMapEvents({ click: (e) => onChange(e.latlng) })
  return null
}

type Props = { value: Point | null; onChange: (p: Point) => void }

// Click the map to drop the pin, or drag the pin to move it.
export default function LocationPicker({ value, onChange }: Props) {
  return (
    <MapContainer center={value ?? START} zoom={13} className="isolate h-64 rounded-md border">
      <TileLayer
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      />
      <ClickToPick onChange={onChange} />
      {value && (
        <Marker
          position={value}
          icon={pin}
          draggable
          eventHandlers={{ dragend: (e) => onChange((e.target as L.Marker).getLatLng()) }}
        />
      )}
    </MapContainer>
  )
}
