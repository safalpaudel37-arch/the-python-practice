import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth/user'
import { LoginClient } from './LoginClient'

export const metadata = {
  title: 'Log in — PyPractice',
}

export const dynamic = 'force-dynamic'

interface Props {
  searchParams: Promise<{ error?: string; message?: string; tab?: string }>
}

export default async function LoginPage({ searchParams }: Props) {
  const user = await getCurrentUser()
  if (user) redirect(user.role === 'ADMIN' ? '/zxcvbn/admin' : '/python')

  const params = await searchParams
  return (
    <LoginClient
      initialError={params.error}
      initialMessage={params.message}
      initialTab={params.tab === 'signup' ? 'signup' : 'login'}
    />
  )
}
