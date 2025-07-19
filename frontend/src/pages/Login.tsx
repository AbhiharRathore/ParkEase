import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import FormField from '@/components/FormField'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { api } from '@/lib/api'
import { homeFor, setSession } from '@/lib/session'
import type { Session } from '@/lib/types'
import AuthCard from './AuthCard'

// Only follow ?next= to a path inside this app; "//site" would leave it.
const safeNext = (next: string | null) =>
  next?.startsWith('/') && !next.startsWith('//') ? next : null

export default function Login() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [form, setForm] = useState({ username: '', password: '' })
  const [errors, setErrors] = useState({ username: '', password: '' })
  const [serverError, setServerError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    const found = {
      username: form.username.trim() ? '' : 'Enter your username',
      password: form.password ? '' : 'Enter your password',
    }
    setErrors(found)
    if (busy || found.username || found.password) return
    setBusy(true)
    setServerError('')
    try {
      const session = await api<Session>('/api/auth/login', { method: 'POST', body: form })
      setSession(session)
      navigate(safeNext(params.get('next')) ?? homeFor(session.role))
    } catch (err) {
      setServerError((err as Error).message)
      setBusy(false)
    }
  }

  return (
    <AuthCard title="Log in" onSubmit={submit}>
      <FormField label="Username" error={errors.username}>
        <Input
          autoComplete="username"
          aria-invalid={!!errors.username}
          value={form.username}
          onChange={(e) => setForm({ ...form, username: e.target.value })}
        />
      </FormField>
      <FormField label="Password" error={errors.password}>
        <Input
          type="password"
          autoComplete="current-password"
          aria-invalid={!!errors.password}
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
        />
      </FormField>
      {serverError && (
        <p role="alert" className="text-sm text-destructive">
          {serverError}
        </p>
      )}
      <Button type="submit" className=" w-full" disabled={busy}>
        {busy ? 'Checking…' : 'Log in'}
      </Button>
      <Link to="/register" className="text-sm underline-offset-4 hover:underline">
        New here? Create an account
      </Link>
    </AuthCard>
  )
}
