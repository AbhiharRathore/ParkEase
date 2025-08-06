import { Link } from 'react-router'
import { buttonVariants } from '@/components/ui/button'

export default function NotFound() {
  return (
    <main className="bg-asphalt text-card">
      <div className="mx-auto max-w-6xl px-4 py-24 md:px-6">
        <h1 className="mb-4 font-display text-[48px] leading-[0.95] font-bold uppercase md:text-[88px]">
          Wrong turn
        </h1>
        <p className="mb-8 text-line">There's no page at this address. The lots are this way.</p>
        <Link to="/lots" className={buttonVariants()}>
          Back to lots
        </Link>
      </div>
    </main>
  )
}
