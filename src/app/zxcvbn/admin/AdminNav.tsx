'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LayoutDashboard, ListChecks } from 'lucide-react'

const ITEMS = [
  { href: '/zxcvbn/admin', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/zxcvbn/admin/questions', label: 'Questions', icon: ListChecks },
]

export function AdminNav() {
  const pathname = usePathname()
  return (
    <nav className="mt-2 flex flex-col gap-1">
      {ITEMS.map(({ href, label, icon: Icon }) => {
        const active = pathname === href
        return (
          <Link
            key={href}
            href={href}
            className={`flex h-9 items-center gap-2.5 rounded-lg px-3 text-[13.5px] transition-colors duration-150 ${
              active
                ? 'bg-white/10 font-medium text-white'
                : 'text-white/60 hover:text-white'
            }`}
          >
            <Icon className="size-4" strokeWidth={1.5} />
            {label}
          </Link>
        )
      })}
    </nav>
  )
}
