import { Chart as ChartJS, registerables, type Plugin } from 'chart.js'
import { Chart } from 'react-chartjs-2'
import { barColors, cssVar } from '@/lib/theme'

ChartJS.register(...registerables)
ChartJS.defaults.animation = false

type Props = {
  type: 'bar' | 'doughnut'
  title: string
  labels: string[]
  values: number[]
  colors?: string[]
  center?: { value: string | number; label: string }
  money?: boolean
}

export default function ChartCard({ type, title, labels, values, colors, center, money }: Props) {
  const bar = type === 'bar'
  const palette = barColors(values).map(cssVar)

  // Writes each value above its bar so nobody has to read the axis.
  const valueLabels: Plugin = {
    id: 'valueLabels',
    afterDatasetsDraw(chart) {
      if (!bar) return
      chart.ctx.textAlign = 'center'
      chart.getDatasetMeta(0).data.forEach((point, i) => {
        chart.ctx.fillText(
          money ? `₹${Math.round(values[i])}` : String(values[i]),
          point.x,
          point.y - 8,
        )
      })
    },
  }

  return (
    <div className="h-full rounded-lg border bg-card p-6">
      <p className="mb-4 font-mono text-xs uppercase text-muted-foreground">{title}</p>
      {values.length ? (
        <div className="relative h-60">
          <Chart
            type={type}
            plugins={[valueLabels]}
            data={{
              labels,
              datasets: [{ data: values, backgroundColor: colors ?? palette, borderWidth: 0 }],
            }}
            options={{
              maintainAspectRatio: false,
              layout: { padding: { top: 24 } },
              plugins: { legend: { display: !bar && !center, position: 'bottom' } },
              ...(bar
                ? { scales: { y: { beginAtZero: true, ticks: { display: false } } } }
                : { cutout: '80%' }),
            }}
          />
          {center && (
            <div className="pointer-events-none absolute inset-0 top-6 grid place-content-center text-center">
              <span className="font-mono text-3xl font-semibold">{center.value}</span>
              <span className="font-mono text-xs uppercase text-muted-foreground">
                {center.label}
              </span>
            </div>
          )}
        </div>
      ) : (
        <p className="rounded-md border border-dashed p-6">
          This chart fills in after the first finished booking.
        </p>
      )}
    </div>
  )
}
