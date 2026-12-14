import { createServerClient } from '@supabase/ssr'
import type { User } from '@supabase/supabase-js'
import { deleteCookie, getCookie, getCookies, getRequest, setCookie, setResponseHeader } from '@tanstack/react-start/server'

const productionHost = 'handoffos.netlify.app'
const previewHost = /^(?:deploy-preview-\d+|agent-[a-f0-9]{24})--handoffos\.netlify\.app$/
const trustedPreviewHosts = new Set(['deploy-preview-2--incomparable-caramel-81f82c.netlify.app'])
const recoveryCookie = 'handoffos-recovery'
const transientCookie = 'handoffos-transient'

export function authOrigin(url: URL) {
  if (url.protocol === 'https:' && !url.port && (url.hostname === productionHost || previewHost.test(url.hostname) || trustedPreviewHosts.has(url.hostname))) return url.origin
  if (import.meta.env.DEV && url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname) && ['3000', '8889'].includes(url.port)) return url.origin
  return null
}

export function authMutationOrigin() {
  const request = getRequest()
  const origin = authOrigin(new URL(request.url))
  return origin && origin === request.headers.get('origin') ? origin : null
}

function cookieOptions() {
  return { path: '/', sameSite: 'lax' as const, httpOnly: true, secure: new URL(getRequest().url).protocol === 'https:' }
}

function sessionCookieName() {
  return `${cookieOptions().secure ? '__Host-' : ''}handoffos-session`
}

export function createAuthClient(persistent = !getCookie(transientCookie)) {
  setResponseHeader('Cache-Control', 'private, no-store')
  const url = process.env.SUPABASE_URL
  const key = process.env.SUPABASE_PUBLISHABLE_KEY
  if (!url || !key) return null

  const jar = new Map(Object.entries(getCookies()))
  return createServerClient(url, key, {
    cookieOptions: { ...cookieOptions(), name: sessionCookieName() },
    cookies: {
      getAll: () => Array.from(jar, ([name, value]) => ({ name, value })),
      setAll: (updates) => {
        for (const { name, value, options } of updates) {
          if (options.maxAge === 0) jar.delete(name)
          else jar.set(name, value)
          const maxAge = options.maxAge === 0 ? 0 : name.endsWith('-code-verifier') ? 86_400 : persistent ? options.maxAge : undefined
          setCookie(name, value, { ...options, ...cookieOptions(), maxAge })
        }
      },
    },
  })
}

export function setSessionPersistence(persistent: boolean) {
  if (persistent) deleteCookie(transientCookie, cookieOptions())
  else setCookie(transientCookie, '1', cookieOptions())
}

export function clearLocalSession() {
  const name = sessionCookieName()
  for (const cookie of Object.keys(getCookies())) {
    if (cookie === name || cookie.startsWith(`${name}.`) || cookie === `${name}-code-verifier`) deleteCookie(cookie, cookieOptions())
  }
  deleteCookie(transientCookie, cookieOptions())
  deleteCookie(recoveryCookie, cookieOptions())
}

export function setRecoverySession(userId?: string) {
  if (userId) setCookie(recoveryCookie, userId, { ...cookieOptions(), maxAge: 900 })
  else deleteCookie(recoveryCookie, cookieOptions())
}

export function isRecoverySession(user: User) {
  return getCookie(recoveryCookie) === user.id
}

export async function getVerifiedAuthUser(supabase = createAuthClient()) {
  if (!supabase) return null
  const { data, error } = await supabase.auth.getUser()
  if (error || !data.user?.email || !data.user.email_confirmed_at) return null
  return data.user
}

export function appIdentityId(userId: string) {
  return `supabase:${userId}`
}

export function appUser(user: User) {
  const { full_name: name, avatar_url: avatar } = user.user_metadata
  return {
    id: appIdentityId(user.id),
    email: user.email!,
    name: typeof name === 'string' ? name.trim().slice(0, 120) || null : null,
    pictureUrl: typeof avatar === 'string' ? avatar.slice(0, 2048) : null,
  }
}

export async function getAppUser() {
  const user = await getVerifiedAuthUser()
  return user && !isRecoverySession(user) ? appUser(user) : null
}
