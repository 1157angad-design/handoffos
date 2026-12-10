import { createFileRoute, Link } from '@tanstack/react-router'
import { ArrowRight, LoaderCircle, LockKeyhole } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { AuthLoading } from '@/components/auth-screen'
import { Logo } from '@/components/logo'
import { getAuthState, resetPassword } from '@/lib/auth'

export const Route = createFileRoute('/reset-password')({
  loader: async () => (await getAuthState()).recovery,
  pendingComponent: AuthLoading,
  component: ResetPassword,
})

function ResetPassword() {
  const recovery = Route.useLoaderData()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const password = String(data.get('password'))
    if (password !== String(data.get('confirm'))) {
      setError('Passwords do not match.')
      return
    }
    setBusy(true)
    setError('')
    try {
      const result = await resetPassword({ data: { password } })
      if (result.error) setError(result.error)
      else window.location.replace('/dashboard')
    } catch {
      setError('Unable to update your password.')
    } finally {
      setBusy(false)
    }
  }

  return <main className="single-auth"><Logo /><div className="single-auth-card">
    <span className="auth-overline">SECURE PASSWORD RESET</span><h1>Choose a new password</h1>
    <p>Use at least 8 characters. Your new password takes effect immediately.</p>
    {!recovery ? <div className="auth-error" role="alert">This recovery session is missing or expired. <Link to="/forgot-password">Request a new link.</Link></div> : <form onSubmit={submit}>
      <label>New password<div className="input-icon"><LockKeyhole /><input name="password" type="password" autoComplete="new-password" minLength={8} maxLength={256} required /></div></label>
      <label>Confirm password<div className="input-icon"><LockKeyhole /><input name="confirm" type="password" autoComplete="new-password" minLength={8} maxLength={256} required /></div></label>
      {error && <div className="auth-error" role="alert">{error}</div>}
      <button className="button button--primary auth-submit" disabled={busy}>{busy ? <LoaderCircle className="spin" /> : <>Update password <ArrowRight /></>}</button>
    </form>}
  </div></main>
}
