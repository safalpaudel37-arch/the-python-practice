import { cache } from 'react'
import type { User } from '@supabase/supabase-js'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { prisma } from '@/lib/prisma'

export type CurrentUser = {
  id: string
  email: string
  handle: string
  name: string | null
  role: 'USER' | 'ADMIN'
  points: number
  currentStreak: number
  bestStreak: number
}

function baseHandle(user: User): string {
  const fromName = (user.user_metadata?.name as string | undefined)
    ?.toLowerCase()
    .replace(/[^a-z0-9]+/g, '')
  const fromEmail = user.email?.split('@')[0].toLowerCase().replace(/[^a-z0-9]+/g, '')
  return (fromName || fromEmail || 'learner').slice(0, 20) || 'learner'
}

async function ensureProfile(user: User) {
  const existing = await prisma.profile.findUnique({ where: { id: user.id } })
  if (existing) return existing

  const email = user.email!
  const metaName = (user.user_metadata?.name as string | undefined) ?? null

  // Re-link an existing profile when the Auth user was deleted and recreated with a new UUID.
  const byEmail = await prisma.profile.findFirst({
    where: { email: { equals: email, mode: 'insensitive' } },
  })
  if (byEmail) {
    return prisma.profile.update({
      where: { id: byEmail.id },
      data: {
        id: user.id,
        email,
        ...(metaName && !byEmail.name ? { name: metaName } : {}),
      },
    })
  }

  const base = baseHandle(user)
  // Retry with a numeric suffix if the handle is taken.
  for (let i = 0; i < 5; i++) {
    const handle = i === 0 ? base : `${base}${Math.floor(Math.random() * 10000)}`
    try {
      // Everyone starts as USER; promote to ADMIN manually via the Supabase
      // dashboard (UPDATE profiles SET role='ADMIN' WHERE email='...').
      return await prisma.profile.create({
        data: {
          id: user.id,
          email,
          handle,
          name: metaName,
        },
      })
    } catch (e: unknown) {
      const code = (e as { code?: string }).code
      if (code !== 'P2002') throw e
      // Unique clash: if it was id or email (concurrent create or recreated Auth user), reconcile it.
      const raced = await prisma.profile.findUnique({ where: { id: user.id } })
      if (raced) return raced
      const racedEmail = await prisma.profile.findFirst({
        where: { email: { equals: email, mode: 'insensitive' } },
      })
      if (racedEmail) {
        return prisma.profile.update({
          where: { id: racedEmail.id },
          data: { id: user.id, email },
        })
      }
    }
  }
  throw new Error('Could not allocate a unique handle')
}

/**
 * The signed-in user with their profile, or null for guests.
 * Cached per request; creates the Profile row on first sight of a user.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  try {
    const supabase = await createSupabaseServerClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user?.email) return null

    const profile = await ensureProfile(user)
    return {
      id: profile.id,
      email: profile.email,
      handle: profile.handle,
      name: profile.name,
      role: profile.role,
      points: profile.points,
      currentStreak: profile.currentStreak,
      bestStreak: profile.bestStreak,
    }
  } catch (e) {
    console.error('[auth] getCurrentUser failed', e)
    return null
  }
})
