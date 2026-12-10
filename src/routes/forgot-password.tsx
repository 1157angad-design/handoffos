import { createFileRoute, Link } from '@tanstack/react-router'
import { ArrowLeft, ArrowRight, LoaderCircle, Mail } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Logo } from '@/components/logo'
import { requestPasswordReset } from '@/lib/auth'

export const Route = createFileRoute('/forgot-password')({
  validateSearch: (search: Record<string, unknown>): { authError?: 'callback' } => search.authError === 'callback' ? { authError: 'callback' } : {},
  component: ForgotPassword,
})

function ForgotPassword() {
  const { authError } = Route.useSearch()
  const [state, setState] = useState<'idle' | 'loading' | 'sent'>('idle')
  const [error, setError] = useState(authError ? 'This recovery link is invalid or expired. Request a new link.' : '')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setState('loading')
    setError('')
    try {
      const email = String(new FormData(event.currentTarget).get('email'))
      const result = await requestPasswordReset({ data: { email } })
      if (result.error) {
        setError(result.error)
        setState('idle')
      } else setState('sent')
    } catch {
      setState('idle')
      setError('Unable to send the recovery email.')
    }
  }

  return <main className="single-auth"><Logo /><div className="single-auth-card">
    <Link to="/login" className="back-link"><ArrowLeft /> Back to sign in</Link>
    <span className="auth-overline">ACCOUNT RECOVERY</span><h1>Reset your password</h1>
    <p>Enter your account email. We’ll send a secure, time-limited recovery link.</p>
    {state === 'sent' ? <div className="recovery-sent" role="status"><Mail /><h2>Check your inbox</h2><p>If an account exists for that address, a recovery link is on its way.</p><Link to="/login" className="button button--secondary">Return to sign in</Link></div> : <form onSubmit={submit}>
      <label>Work email<div className="input-icon"><Mail /><input name="email" type="email" required maxLength={254} autoComplete="email" placeholder="you@company.com" /></div></label>
      {error && <div className="auth-error" role="alert">{error}</div>}
      <button className="button button--primary auth-submit" disabled={state === 'loading'}>{state === 'loading' ? <LoaderCircle className="spin" /> : <>Send recovery link <ArrowRight /></>}</button>
    </form>}
  </div></main>
}
