'use client'

import { useState, useRef, useEffect } from 'react'
import Link from 'next/link'
import { Flame } from 'lucide-react'
import { signOutAction } from '@/lib/auth/actions'
import type { CurrentUser } from '@/lib/auth/user'

export function UserMenu({ user }: { user: CurrentUser | null }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [open])

  if (!user) {
    return (
      <Link
        href="/login"
        className="flex h-8 items-center rounded-lg border border-line-2 px-3 text-[13px] font-medium text-ink-2 transition-colors duration-150 hover:bg-surface-2 hover:text-ink"
      >
        Log in
      </Link>
    )
  }

  const initial = (user.name ?? user.handle).charAt(0).toUpperCase()

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label="Account menu"
        className="grid size-8 place-items-center rounded-full border border-line-2 bg-surface-2 text-[13px] font-medium text-ink transition-colors duration-150 hover:border-copper"
      >
        {initial}
      </button>
      {open && (
        <div className="absolute right-0 top-10 z-50 w-52 rounded-xl border border-line bg-surface p-1.5 shadow-[var(--shadow-lg)] animate-[pp-pop_.16s_cubic-bezier(0.22,1,0.36,1)_both]">
          <div className="mb-1 border-b border-line px-3 py-2">
            <p className="truncate text-sm font-medium text-ink">@{user.handle}</p>
            <p className="mt-0.5 flex items-center gap-1.5 font-mono text-[11px] tabular-nums text-ink-3">
              <span>{user.points} pts</span>
              <span>·</span>
              <span className="inline-flex items-center gap-1 text-copper">
                <Flame className="size-3" strokeWidth={1.5} />
                {user.currentStreak}
              </span>
            </p>
          </div>
          <MenuLink href="/profile" onClick={() => setOpen(false)}>Profile</MenuLink>
          <MenuLink href="/leaderboard" onClick={() => setOpen(false)}>Leaderboard</MenuLink>
          {user.role === 'ADMIN' && (
            <MenuLink href="/zxcvbn/admin" onClick={() => setOpen(false)}>Admin</MenuLink>
          )}
          <form action={signOutAction}>
            <button className="w-full rounded-lg px-3 py-2 text-left text-sm text-red transition-colors duration-150 hover:bg-red-100">
              Sign out
            </button>
          </form>
        </div>
      )}
    </div>
  )
}

function MenuLink({
  href,
  onClick,
  children,
}: {
  href: string
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className="block rounded-lg px-3 py-2 text-sm text-ink-2 transition-colors duration-150 hover:bg-surface-2 hover:text-ink"
    >
      {children}
    </Link>
  )
}
