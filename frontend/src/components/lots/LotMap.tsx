import { useEffect } from 'react'
import 'leaflet/dist/leaflet.css'
import { CircleMarker, MapContainer, Marker, TileLayer, useMap } from 'react-leaflet'
import { pointOf, type Point } from '@/lib/lots'
import type { Lot } from '@/lib/types'
import { pricePin } from './pricePin'

type Props = {
  lots: Lot[]
  hoveredId: number | null
  here?: Point | null
  onHover: (id: number | null) => void
  onSelect: (id: number) => void
}

// Refit only when the set of pins changes, not on every hover, so the user's zoom survives.
function FitToLots({ points }: { points: Point[] }) {
  const map = useMap()
  const key = points.map((p) => `${p.lat},${p.lng}`).join('|')
  useEffect(() => {
    if (key)
      map.fitBounds(
        key.split('|').map((p) => p.split(',').map(Number) as [number, number]),
        { padding: [48, 48], maxZoom: 15 },
      )
  }, [key, map])
  return null
}

// Lots saved before coordinates existed still appear in the list, but get no pin.
// "isolate" keeps Leaflet's high z-indexes inside the map, under dialogs and sheets.
export default function LotMap({ lots, hoveredId, here, onHover, onSelect }: Props) {
  const placed = lots.flatMap((lot) => {
    const point = pointOf(lot)
    return point ? [{ lot, point }] : []
  })
  return (
    <MapContainer
      center={[12.9716, 77.5946]}
      zoom={12}
      scrollWheelZoom={false}
      className="isolate h-full min-h-60"
    >
      <TileLayer
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      />
      {placed.map(({ lot, point }) => (
        <Marker
          key={lot.id}
          position={[point.lat, point.lng]}
          icon={pricePin(lot, hoveredId === lot.id)}
          title={lot.name}
          zIndexOffset={hoveredId === lot.id ? 1000 : 0}
          eventHandlers={{
            mouseover: () => onHover(lot.id),
            mouseout: () => onHover(null),
            click: () => onSelect(lot.id),
          }}
        />
      ))}
      {here && <CircleMarker center={[here.lat, here.lng]} radius={7} />}
      <FitToLots points={placed.map((p) => p.point)} />
    </MapContainer>
  )
}
