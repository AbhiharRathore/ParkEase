import { Button } from '@/components/ui/button'

type Props = { page: number; pages: number; onGo: (page: number) => void }

export default function Pager({ page, pages, onGo }: Props) {
  return (
    <nav aria-label="Pages" className="mt-6 flex items-center justify-center gap-4">
      <Button variant="secondary" disabled={page <= 1} onClick={() => onGo(page - 1)}>
        Prev
      </Button>
      <span className="font-mono text-xs uppercase">
        Page {page} of {pages || 1}
      </span>
      <Button variant="secondary" disabled={page >= pages} onClick={() => onGo(page + 1)}>
        Next
      </Button>
    </nav>
  )
}
