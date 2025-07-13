import { Button as ButtonPrimitive } from '@base-ui/react/button'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const buttonVariants = cva(
  'inline-flex shrink-0 items-center justify-center gap-2 rounded-md border font-mono text-[13px] font-semibold tracking-[0.08em] whitespace-nowrap uppercase transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:translate-y-px disabled:pointer-events-none disabled:opacity-40',
  {
    variants: {
      variant: {
        primary: 'border-accent bg-accent text-ink hover:bg-accent/85',
        secondary: 'border-ink-2 bg-transparent text-current hover:bg-ink/5',
        ghost: 'border-transparent bg-transparent text-current underline-offset-4 hover:underline',
        danger: 'border-occupied bg-transparent text-occupied-ink hover:bg-occupied/10',
      },
      size: {
        md: 'h-11 px-5',
        // Smaller on screen, but still a 44px target for a finger.
        sm: 'h-9 px-3 pointer-coarse:min-h-11',
        icon: 'size-11',
      },
    },
    defaultVariants: { variant: 'primary', size: 'md' },
  },
)

function Button({
  className,
  variant,
  size,
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return <ButtonPrimitive className={cn(buttonVariants({ variant, size, className }))} {...props} />
}

export { Button, buttonVariants }
