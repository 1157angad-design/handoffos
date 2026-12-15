import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import { appUser, authMutationOrigin, clearLocalSession, createAuthClient, getVerifiedAuthUser, isRecoverySession, setRecoverySession, setSessionPersistence } from '@/server/auth.server'

const unavailable = { error: 'Sign-in is temporarily unavailable. Please try again later.' }
const invalidOrigin = { error: 'Open HandoffOS directly on its production or Deploy Preview URL and try again.' }
const email = z.string().trim().email().max(254)
const password = z.string().min(8).max(256)
const name = z.string().trim().min(1).max(120)

export const getAuthState = createServerFn({ method: 'GET' }).handler(async () => {
  const user = await getVerifiedAuthUser()
  if (!user) return { user: null, recovery: false }
  const recovery = isRecoverySession(user)
  return { user: recovery ? null : appUser(user), recovery }
})

export const signIn = createServerFn({ method: 'POST' })
  .inputValidator(z.object({ email, password, persistent: z.boolean() }))
  .handler(async ({ data }) => {
    if (!authMutationOrigin()) return invalidOrigin
    const supabase = createAuthClient(data.persistent)
    if (!supabase) return unavailable
    const { error } = await supabase.auth.signInWithPassword({ email: data.email, password: data.password })
    if (error) {
      if (error.code === 'email_not_confirmed') return { error: 'Check your email to verify your address before signing in.' }
      if (error.code === 'invalid_credentials') return { error: 'The email or password is incorrect.' }
      return { error: 'Unable to sign in. Please try again.' }
    }
    setSessionPersistence(data.persistent)
    setRecoverySession()
    return { error: null }
  })

export const signUp = createServerFn({ method: 'POST' })
  .inputValidator(z.object({ email, password, name }))
  .handler(async ({ data }) => {
    const origin = authMutationOrigin()
    if (!origin) return invalidOrigin
    const supabase = createAuthClient(true)
    if (!supabase) return unavailable
    const { data: result, error } = await supabase.auth.signUp({
      email: data.email,
      password: data.password,
      options: { data: { full_name: data.name }, emailRedirectTo: `${origin}/auth/callback` },
    })
    if (error) return { error: error.code === 'weak_password' ? 'Use a stronger password and try again.' : 'Unable to create this account. Please try again.' }
    if (result.session) {
      setSessionPersistence(true)
      setRecoverySession()
    }
    return { error: null, signedIn: Boolean(result.session) }
  })

export const signInWithGoogle = createServerFn({ method: 'POST' }).handler(async () => {
  const origin = authMutationOrigin()
  if (!origin) return invalidOrigin
  const supabase = createAuthClient()
  if (!supabase) return unavailable
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: `${origin}/auth/callback`, skipBrowserRedirect: true },
  })
  if (error || !data.url) return { error: 'Unable to start Google sign-in. Please try again.' }
  return { error: null, url: data.url }
})

export const signOut = createServerFn({ method: 'POST' }).handler(async () => {
  if (!authMutationOrigin()) return invalidOrigin
  const supabase = createAuthClient()
  try {
    await supabase?.auth.signOut({ scope: 'local' })
  } finally {
    clearLocalSession()
  }
  return { error: null }
})

export const requestPasswordReset = createServerFn({ method: 'POST' })
  .inputValidator(z.object({ email }))
  .handler(async ({ data }) => {
    const origin = authMutationOrigin()
    if (!origin) return invalidOrigin
    const supabase = createAuthClient()
    if (!supabase) return unavailable
    const { error } = await supabase.auth.resetPasswordForEmail(data.email, { redirectTo: `${origin}/auth/callback` })
    return { error: error ? 'Unable to send a reset link. Please try again.' : null }
  })

export const resetPassword = createServerFn({ method: 'POST' })
  .inputValidator(z.object({ password }))
  .handler(async ({ data }) => {
    if (!authMutationOrigin()) return invalidOrigin
    const supabase = createAuthClient()
    const user = await getVerifiedAuthUser(supabase)
    if (!supabase || !user || !isRecoverySession(user)) return { error: 'This recovery session is missing or expired.' }
    const { error } = await supabase.auth.updateUser({ password: data.password })
    if (error) return { error: error.code === 'same_password' ? 'Choose a password different from your current password.' : 'Unable to update your password. Try a stronger password or request a new link.' }
    setRecoverySession()
    return { error: null }
  })

export const updateProfile = createServerFn({ method: 'POST' })
  .inputValidator(z.object({ name }))
  .handler(async ({ data }) => {
    if (!authMutationOrigin()) return invalidOrigin
    const supabase = createAuthClient()
    const user = await getVerifiedAuthUser(supabase)
    if (!supabase || !user || isRecoverySession(user)) return { error: 'Sign in to update your profile.' }
    const { error } = await supabase.auth.updateUser({ data: { full_name: data.name } })
    return { error: error ? 'Unable to update the profile.' : null }
  })
