import type { FormEvent, ReactNode } from 'react'

type Props = { title: string; onSubmit: (e: FormEvent) => void; children: ReactNode }

// Login and register share this centred card.
export default function AuthCard({ title, onSubmit, children }: Props) {
  return (
    <main className="px-6 py-12">
      <form
        noValidate
        onSubmit={onSubmit}
        className="mx-auto grid max-w-[400px] gap-4 rounded-lg border bg-card p-6"
      >
        <h1 className="text-3xl font-bold uppercase">{title}</h1>
        {children}
      </form>
    </main>
  )
}
