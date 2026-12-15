import { Outlet, createFileRoute, redirect } from '@tanstack/react-router'
import { getAuthState } from '@/lib/auth'
export const Route = createFileRoute('/dashboard')({
  beforeLoad: async () => {
    const { user, recovery } = await getAuthState()
    if (recovery) throw redirect({ to: '/reset-password' })
    if (!user) throw redirect({ to: '/login' })
    return { user }
  },
  component: () => <Outlet />,
})
