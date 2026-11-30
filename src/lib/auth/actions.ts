'use server'

import { revalidatePath } from 'next/cache'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { getCurrentUser } from '@/lib/auth/user'
import {
  formatSignInError,
  formatSignUpError,
  isObfuscatedDuplicateSignUp,
} from '@/lib/auth/errors'

export type AuthFormState = {
  error?: string
  message?: string
  fields?: {
    name?: string
    email?: string
  }
}

/** Admins live in the admin area; everyone else practices. */
const homeFor = (role: 'USER' | 'ADMIN' | undefined) =>
  role === 'ADMIN' ? '/zxcvbn/admin' : '/python'

function validEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

async function getRequestOrigin(): Promise<string> {
  const h = await headers()
  const origin = h.get('origin')
  if (origin) return origin
  const proto = h.get('x-forwarded-proto') ?? 'http'
  const host = h.get('x-forwarded-host') ?? h.get('host') ?? 'localhost:3000'
  return `${proto}://${host}`
}

export async function signInAction(
  _prev: AuthFormState,
  formData: FormData
): Promise<AuthFormState> {
  const email = String(formData.get('email') ?? '').trim()
  const password = String(formData.get('password') ?? '')

  if (!validEmail(email)) return { error: 'Enter a valid email address.', fields: { email } }
  if (!password) return { error: 'Enter your password.', fields: { email } }

  const supabase = await createSupabaseServerClient()
  const { error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) {
    return { error: formatSignInError(error.message, error.code), fields: { email } }
  }

  const user = await getCurrentUser()
  if (!user) {
    await supabase.auth.signOut()
    return {
      error: 'Signed in, but could not initialize your learner profile. Please try again.',
      fields: { email },
    }
  }

  revalidatePath('/', 'layout')
  redirect(homeFor(user.role))
}

export async function signUpAction(
  _prev: AuthFormState,
  formData: FormData
): Promise<AuthFormState> {
  const name = String(formData.get('name') ?? '').trim()
  const email = String(formData.get('email') ?? '').trim()
  const password = String(formData.get('password') ?? '')

  if (!name) return { error: 'Tell us your name.', fields: { name, email } }
  if (!validEmail(email)) return { error: 'Enter a valid email address.', fields: { name, email } }
  if (password.length < 8) {
    return { error: 'Password must be at least 8 characters.', fields: { name, email } }
  }

  const supabase = await createSupabaseServerClient()
  const emailRedirectTo = `${await getRequestOrigin()}/auth/callback`
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { name }, emailRedirectTo },
  })
  if (error) {
    return {
      error: formatSignUpError(error.message, error.code, error.status),
      fields: { name, email },
    }
  }

  if (isObfuscatedDuplicateSignUp(data.user)) {
    return {
      error: 'An account with this email already exists. Log in instead.',
      fields: { name, email },
    }
  }

  // If email confirmation is enabled there is no session yet.
  if (!data.session) {
    return {
      message: `We sent a confirmation link to ${email}. Click it to activate your account, then log in.`,
      fields: { email },
    }
  }

  const user = await getCurrentUser()
  if (!user) {
    return {
      error: 'Account created, but your profile could not be initialized. Please log in.',
      fields: { name, email },
    }
  }

  revalidatePath('/', 'layout')
  redirect(homeFor(user.role))
}

export async function signOutAction(): Promise<void> {
  const supabase = await createSupabaseServerClient()
  await supabase.auth.signOut()
  revalidatePath('/', 'layout')
  redirect('/')
}
