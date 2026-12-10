import { createFileRoute, redirect } from '@tanstack/react-router'
import { AuthLoading, AuthScreen } from '@/components/auth-screen'
import { getAuthState } from '@/lib/auth'

export const Route = createFileRoute('/login')({
  validateSearch: (search: Record<string, unknown>): { authError?: 'callback' } => search.authError === 'callback' ? { authError: 'callback' } : {},
  beforeLoad: async ({ search }) => {
    if (search.authError) return
    const { user, recovery } = await getAuthState()
    if (recovery) throw redirect({ to: '/reset-password' })
    if (user) throw redirect({ to: '/dashboard' })
  },
  pendingComponent: AuthLoading,
  component: Login,
})

function Login() {
  const { authError } = Route.useSearch()
  return <AuthScreen mode="login" callbackFailed={Boolean(authError)} />
}
