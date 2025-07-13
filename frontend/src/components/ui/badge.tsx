import type { ComponentProps } from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

// Badge text uses the -ink colours: plain --free and --occupied are too faint for 11px text.
const badgeVariants = cva(
  'inline-flex h-[22px] w-fit items-center rounded-md px-2 font-mono text-[11px] tracking-[0.08em] whitespace-nowrap uppercase',
  {
    variants: {
      variant: {
        free: 'bg-free/10 text-free-ink',
        occupied: 'bg-occupied/10 text-occupied-ink',
        full: 'bg-occupied/10 text-occupied-ink',
        parked: 'bg-accent-soft text-ink',
      },
    },
    defaultVariants: { variant: 'parked' },
  },
)

function Badge({
  className,
  variant,
  ...props
}: ComponentProps<'span'> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />
}

export { Badge }
