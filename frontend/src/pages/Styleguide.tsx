import { useState } from 'react'
import FormField from '@/components/FormField'
import BayRows from '@/components/bays/BayRows'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'

// Development only: every base component on paper and on asphalt, checked against build.md.
const TOKENS = [
  'asphalt',
  'asphalt-2',
  'paper',
  'card',
  'ink',
  'ink-2',
  'line',
  'accent',
  'free',
  'occupied',
]
const SWATCH: Record<string, string> = {
  asphalt: 'bg-asphalt',
  'asphalt-2': 'bg-asphalt-2',
  paper: 'bg-paper',
  card: 'bg-card',
  ink: 'bg-ink',
  'ink-2': 'bg-ink-2',
  line: 'bg-line',
  accent: 'bg-accent',
  free: 'bg-free',
  occupied: 'bg-occupied',
}
const VARIANTS = ['primary', 'secondary', 'ghost', 'danger'] as const
const BAYS = Array.from({ length: 20 }, (_, i) => ({
  number: i + 1,
  status: i < 12 ? ('occupied' as const) : ('free' as const),
}))

function Label({ children }: { children: string }) {
  return (
    <p className="mb-4 border-b border-line pb-2 font-mono text-xs tracking-[0.12em] uppercase text-ink-2">
      {children}
    </p>
  )
}

function Controls() {
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center gap-4">
        {VARIANTS.map((v) => (
          <Button key={v} variant={v}>
            {v}
          </Button>
        ))}
        <Button size="sm" variant="secondary">
          Small
        </Button>
        <Button disabled>Disabled</Button>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <FormField label="Vehicle number">
          <Input placeholder="KA01AB1234" />
        </FormField>
        <FormField label="PIN code" error="PIN code must be exactly 6 digits">
          <Input inputMode="numeric" aria-invalid defaultValue="5600" />
        </FormField>
      </div>
    </div>
  )
}

export default function Styleguide() {
  const [open, setOpen] = useState(false)
  return (
    <main>
      <section className="mx-auto max-w-[1200px] px-4 py-12 md:px-6 lg:px-8">
        <h1 className="mb-12 font-display text-[32px] leading-none uppercase md:text-[48px]">
          Style guide
        </h1>

        <Label>Type scale</Label>
        <div className="mb-12 grid gap-4">
          <p className="font-display text-[48px] leading-[0.95] uppercase md:text-[88px]">
            Park first.
          </p>
          <h2 className="font-display text-[24px] leading-[1.1] uppercase md:text-[28px]">
            Lots near you
          </h2>
          <h3 className="font-display text-[20px] leading-[1.2] uppercase md:text-[22px]">
            MG Road Metro
          </h3>
          <p className="text-base">
            Book a bay before you arrive. Pay only for the hours you stay.
          </p>
          <p className="text-sm text-ink-2">Billed per started hour, one hour minimum.</p>
          <p className="font-mono text-[32px] font-semibold tabular-nums md:text-[40px]">
            01:24:07 · ₹120.00
          </p>
        </div>

        <Label>Palette</Label>
        <div className="mb-12 grid grid-cols-5 gap-4 md:grid-cols-10">
          {TOKENS.map((t) => (
            <div key={t}>
              <div className={`mb-2 h-12 rounded-md border border-line ${SWATCH[t]}`} />
              <p className="font-mono text-[11px] text-ink-2">{t}</p>
            </div>
          ))}
        </div>

        <Label>Controls on paper</Label>
        <div className="mb-12">
          <Controls />
        </div>

        <Label>Badges</Label>
        <div className="mb-12 flex flex-wrap gap-4">
          <Badge variant="free">Free</Badge>
          <Badge variant="occupied">Occupied</Badge>
          <Badge variant="full">Full</Badge>
          <Badge variant="parked">Parked</Badge>
        </div>

        <Label>Card and rows</Label>
        <div className="mb-12 grid gap-4 lg:grid-cols-[7fr_5fr]">
          <div className="rounded-lg border border-line bg-card">
            {['Indiranagar 100 Ft Road', 'Koramangala 5th Block', 'MG Road Metro'].map(
              (name, i) => (
                <div
                  key={name}
                  className="flex min-h-[52px] items-center gap-4 border-b border-line px-4 last:border-0 hover:bg-paper"
                >
                  <span className="flex-1">{name}</span>
                  <span className="font-mono tabular-nums">₹{[45, 60, 60][i]}/hr</span>
                  {i === 1 ? (
                    <Badge variant="full">Full</Badge>
                  ) : (
                    <Badge variant="free">{9 + i} free</Badge>
                  )}
                </div>
              ),
            )}
          </div>
          <div className="rounded-lg border border-line bg-card p-6">
            <h3 className="mb-2 font-display text-[22px] uppercase">Dialog</h3>
            <p className="mb-4 text-ink-2">Opens a dialog on a 60% asphalt backdrop.</p>
            <Button variant="secondary" onClick={() => setOpen(true)}>
              Open dialog
            </Button>
          </div>
        </div>

        <Label>Bays</Label>
        <BayRows bays={BAYS} perRow={10} onSelect={() => {}} />
      </section>

      <section className="bg-asphalt text-card">
        <div className="mx-auto max-w-[1200px] px-4 py-12 md:px-6 lg:px-8">
          <p className="mb-4 border-b border-asphalt-2 pb-2 font-mono text-xs tracking-[0.12em] uppercase text-line">
            Controls on asphalt
          </p>
          <Controls />
        </div>
      </section>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogTitle>Release bay 07?</DialogTitle>
          <p className="text-ink-2">You'll pay ₹80.00.</p>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={() => setOpen(false)}>Release bay</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  )
}
