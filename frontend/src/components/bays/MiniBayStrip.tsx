// Up to 20 thin segments for a lot, occupied share first.
export default function MiniBayStrip({ total, occupied }: { total: number; occupied: number }) {
  if (!total) return null
  const segments = Math.min(total, 20)
  const taken = Math.round((occupied / total) * segments)
  return (
    <span
      role="img"
      aria-label={`${occupied} of ${total} bays taken`}
      className="inline-flex gap-px"
    >
      {Array.from({ length: segments }, (_, i) => (
        <span
          key={i}
          data-testid="segment"
          data-status={i < taken ? 'occupied' : 'free'}
          className={`h-4 w-1 ${i < taken ? 'bg-occupied' : 'bg-free'}`}
        />
      ))}
    </span>
  )
}
