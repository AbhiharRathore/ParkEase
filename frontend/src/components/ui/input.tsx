import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

// The border is --ink-2, not --line: --line is too faint on a card to see the field's edge.
function Input({ className, ...props }: ComponentProps<'input'>) {
  return (
    <input
      className={cn(
        'h-11 w-full min-w-0 rounded-md border border-ink-2 bg-card px-3 text-base text-ink transition-colors duration-150 placeholder:text-ink-2 focus-visible:border-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-40 aria-invalid:border-occupied',
        className,
      )}
      {...props}
    />
  )
}

export { Input }
