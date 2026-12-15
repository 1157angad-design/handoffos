import { createFileRoute, redirect } from '@tanstack/react-router'
import { AuthLoading, AuthScreen } from '@/components/auth-screen'
import { getAuthState } from '@/lib/auth'

export const Route = createFileRoute('/signup')({
  beforeLoad: async () => {
    const { user, recovery } = await getAuthState()
    if (recovery) throw redirect({ to: '/reset-password' })
    if (user) throw redirect({ to: '/dashboard' })
  },
  pendingComponent: AuthLoading,
  component: () => <AuthScreen mode="signup" />,
})
