import type { ReactNode } from 'react'

type Props = { label: string; error?: string; children: ReactNode }

// The label wraps the input, so screen readers announce the label with the field.
export default function FormField({ label, error, children }: Props) {
  return (
    <div>
      <label className="block font-mono text-xs uppercase tracking-widest text-muted-foreground">
        {label}
        <div className="mt-2 text-foreground normal-case tracking-normal">{children}</div>
      </label>
      {error && <p className="mt-2 text-sm text-destructive">{error}</p>}
    </div>
  )
}
