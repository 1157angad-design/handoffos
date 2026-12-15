import { createFileRoute } from '@tanstack/react-router'
import { authOrigin, createAuthClient, setRecoverySession, setSessionPersistence } from '@/server/auth.server'

function redirectTo(location: string) {
  return new Response(null, {
    status: 303,
    headers: { Location: location, 'Cache-Control': 'private, no-store', 'Referrer-Policy': 'no-referrer' },
  })
}

export const Route = createFileRoute('/auth/callback')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url)
        const failed = (recovery = false) => redirectTo(recovery ? '/forgot-password?authError=callback' : '/login?authError=callback')
        if (!authOrigin(url) || url.searchParams.has('error') || url.searchParams.has('error_code')) return failed()
        const code = url.searchParams.get('code')
        const tokenHash = url.searchParams.get('token_hash')
        const type = url.searchParams.get('type')
        const supabase = createAuthClient(true)
        if (!supabase) return failed(type === 'recovery')

        if (code && !tokenHash) {
          const { data, error } = await supabase.auth.exchangeCodeForSession(code)
          if (error || !data.user?.email_confirmed_at) return failed()
          const recovery = 'redirectType' in data && data.redirectType === 'recovery'
          setSessionPersistence(true)
          setRecoverySession(recovery ? data.user.id : undefined)
          return redirectTo(recovery ? '/reset-password' : '/dashboard')
        }

        if (!code && tokenHash && (type === 'email' || type === 'recovery')) {
          const { data, error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type })
          if (error || !data.user?.email_confirmed_at) return failed(type === 'recovery')
          setSessionPersistence(true)
          setRecoverySession(type === 'recovery' ? data.user.id : undefined)
          return redirectTo(type === 'recovery' ? '/reset-password' : '/dashboard')
        }

        return failed()
      },
    },
  },
})
