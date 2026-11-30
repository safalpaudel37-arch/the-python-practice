import type { EmailOtpType } from '@supabase/supabase-js'
import { revalidatePath } from 'next/cache'
import { NextResponse, type NextRequest } from 'next/server'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { getCurrentUser } from '@/lib/auth/user'

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl
  const code = searchParams.get('code')
  const tokenHash = searchParams.get('token_hash')
  const type = searchParams.get('type') as EmailOtpType | null
  const next = searchParams.get('next')
  const errorParam = searchParams.get('error')
  const errorDescription = searchParams.get('error_description')

  const safeNext = next && next.startsWith('/') && !next.startsWith('//') ? next : '/python'
  const redirectLoginError = (msg: string) =>
    NextResponse.redirect(new URL(`/login?error=${encodeURIComponent(msg)}`, request.url))

  if (errorDescription || errorParam) {
    return redirectLoginError(errorDescription ?? errorParam!)
  }

  const supabase = await createSupabaseServerClient()

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (error) return redirectLoginError(error.message)
  } else if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type })
    if (error) return redirectLoginError(error.message)
  } else {
    return redirectLoginError('Invalid or missing confirmation token.')
  }

  const user = await getCurrentUser()
  if (!user) {
    return redirectLoginError('Email confirmed, but your profile could not be initialized. Please log in.')
  }

  revalidatePath('/', 'layout')
  return NextResponse.redirect(
    new URL(user.role === 'ADMIN' ? '/zxcvbn/admin' : safeNext, request.url)
  )
}
