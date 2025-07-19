import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import FormField from '@/components/FormField'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { api } from '@/lib/api'
import { setSession } from '@/lib/session'
import type { Session } from '@/lib/types'
import AuthCard from './AuthCard'

const FIELDS = [
  ['username', 'Username', 'text', 'username'],
  ['email', 'Email', 'email', 'email'],
  ['password', 'Password', 'password', 'new-password'],
] as const

type Form = Record<(typeof FIELDS)[number][0], string>

function validate(form: Form): Form {
  const name = form.username.trim()
  return {
    username: name.length >= 3 && name.length <= 30 ? '' : 'Use 3 to 30 characters',
    email: /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email.trim()) ? '' : 'Enter a valid email',
    password: form.password.length >= 8 ? '' : 'Use at least 8 characters',
  }
}

export default function Register() {
  const navigate = useNavigate()
  const [form, setForm] = useState<Form>({ username: '', email: '', password: '' })
  const [errors, setErrors] = useState<Form>({ username: '', email: '', password: '' })
  const [serverError, setServerError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    const found = validate(form)
    setErrors(found)
    if (busy || Object.values(found).some(Boolean)) return
    setBusy(true)
    setServerError('')
    try {
      setSession(await api<Session>('/api/auth/register', { method: 'POST', body: form }))
      navigate('/dashboard')
    } catch (err) {
      setServerError((err as Error).message)
      setBusy(false)
    }
  }

  return (
    <AuthCard title="Register" onSubmit={submit}>
      {FIELDS.map(([key, label, type, autoComplete]) => (
        <FormField key={key} label={label} error={errors[key]}>
          <Input
            type={type}
            autoComplete={autoComplete}
            aria-invalid={!!errors[key]}
            value={form[key]}
            onChange={(e) => setForm({ ...form, [key]: e.target.value })}
          />
        </FormField>
      ))}
      {serverError && (
        <p role="alert" className="text-sm text-destructive">
          {serverError}
        </p>
      )}
      <Button type="submit" className=" w-full" disabled={busy}>
        {busy ? 'Creating…' : 'Create account'}
      </Button>
      <Link to="/login" className="text-sm underline-offset-4 hover:underline">
        Already registered? Log in
      </Link>
    </AuthCard>
  )
}
