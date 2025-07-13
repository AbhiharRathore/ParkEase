import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'

type Props = {
  loading: boolean
  error: string
  empty?: boolean
  emptyText?: ReactNode
  onRetry: () => void
  children?: ReactNode
}

export default function ListState({ loading, error, empty, emptyText, onRetry, children }: Props) {
  if (loading) return <div className="h-40 animate-pulse rounded-md bg-muted" aria-busy="true" />
  if (error)
    return (
      <div
        role="alert"
        className="rounded-md border border-dashed border-l-4 border-l-destructive p-6"
      >
        <p className="mb-2">{error}.</p>
        <Button variant="ghost" onClick={onRetry}>
          Try again
        </Button>
      </div>
    )
  if (empty) return <div className="rounded-md border border-dashed p-6">{emptyText}</div>
  return children
}
