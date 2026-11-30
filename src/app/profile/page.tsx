import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ArrowLeft, Flame } from 'lucide-react'
import { getCurrentUser } from '@/lib/auth/user'
import { blockAdmins } from '@/lib/auth/admin'
import { getUserStats } from '@/lib/leaderboard'
import { TIER_LABELS, TIER_ORDER, TIER_COLOR_VAR } from '@/lib/config'
import { Logo } from '@/components/brand/Logo'
import { UserMenu } from '@/components/auth/UserMenu'

export const dynamic = 'force-dynamic'

export const metadata = { title: 'Profile — Programming Learner' }

function heatColor(count: number): string {
  if (count === 0) return 'var(--surface-2)'
  if (count === 1) return 'color-mix(in srgb, var(--copper) 28%, transparent)'
  if (count === 2) return 'color-mix(in srgb, var(--copper) 52%, transparent)'
  if (count <= 4) return 'color-mix(in srgb, var(--copper) 78%, transparent)'
  return 'var(--copper)'
}

export default async function ProfilePage() {
  await blockAdmins()
  const user = await getCurrentUser()
  if (!user) redirect('/login')

  const stats = await getUserStats(user.id)
  const joined = stats.joined
    ? stats.joined.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
    : '—'
  const initial = (user.name ?? user.handle).charAt(0).toUpperCase()

  return (
    <div className="pp-screen min-h-[100dvh] bg-background text-foreground">
      <header className="sticky top-0 z-40 border-b border-line bg-background/90 backdrop-blur-sm">
        <div className="mx-auto flex h-14 max-w-[960px] items-center justify-between px-4 sm:px-8">
          <div className="flex items-center gap-4">
            <Link href="/">
              <Logo />
            </Link>
            <Link
              href="/python"
              className="inline-flex items-center gap-1.5 text-[13px] text-ink-2 transition-colors duration-150 hover:text-ink"
            >
              <ArrowLeft className="size-3.5" strokeWidth={1.5} />
              Problems
            </Link>
          </div>
          <UserMenu user={user} />
        </div>
      </header>

      <main className="mx-auto max-w-[960px] px-4 pb-20 sm:px-8">
        {/* Header */}
        <div className="mt-8 flex flex-wrap items-center gap-5">
          <span className="grid size-16 place-items-center rounded-full border border-line-2 bg-surface text-2xl font-medium text-ink">
            {initial}
          </span>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-[28px] font-medium tracking-[-0.015em] text-ink">
              @{user.handle}
            </h1>
            <p className="mt-1 flex flex-wrap items-center gap-2 text-sm tabular-nums text-ink-2">
              <span>Rank #{stats.rank ?? '—'}</span>
              <span>·</span>
              <span>Joined {joined}</span>
              <span>·</span>
              <span className="inline-flex items-center gap-1 text-copper">
                <Flame className="size-3.5" strokeWidth={1.5} />
                {user.currentStreak}-day streak
              </span>
            </p>
          </div>
          <Link
            href="/leaderboard"
            className="inline-flex h-9 items-center rounded-lg border border-line-2 bg-surface px-3.5 text-[13px] font-medium text-ink transition-colors duration-150 hover:bg-surface-2"
          >
            View leaderboard
          </Link>
        </div>

        {/* Stat cards */}
        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatCard label="Solved" value={String(stats.totalSolved)} />
          <StatCard label="Accuracy" value={`${stats.accuracy}%`} />
          <StatCard label="Points" value={String(user.points)} accent />
          <StatCard label="Streak" value={`${user.currentStreak}d`} />
        </div>

        {/* Two-column grid */}
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          {/* Solved by tier */}
          <div className="rounded-xl border border-line bg-surface p-5">
            <p className="text-xs font-medium text-ink-3">
              Solved by difficulty
            </p>
            <div className="mt-4 flex flex-col gap-3.5">
              {TIER_ORDER.map((tier) => {
                const t = stats.solvedByTier[tier] ?? { solved: 0, total: 0 }
                const pct = t.total > 0 ? Math.round((t.solved / t.total) * 100) : 0
                return (
                  <div key={tier}>
                    <div className="mb-1.5 flex items-center justify-between text-xs">
                      <span className="font-medium text-ink-2">
                        {TIER_LABELS[tier]}
                      </span>
                      <span className="font-mono tabular-nums text-ink-3">
                        {t.solved}/{t.total}
                      </span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-surface-2">
                      <div
                        className="h-full origin-left rounded-full animate-[pp-bar_.6s_cubic-bezier(0.22,1,0.36,1)_both]"
                        style={{ width: `${pct}%`, backgroundColor: TIER_COLOR_VAR[tier] }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Activity heatmap */}
          <div className="rounded-xl border border-line bg-surface p-5">
            <p className="text-xs font-medium text-ink-3">
              Activity · last 10 weeks
            </p>
            <div className="mt-4 flex max-w-[280px] flex-wrap gap-1">
              {stats.heatmap.map((d) => (
                <span
                  key={d.date}
                  title={`${d.date}: ${d.count} attempt${d.count === 1 ? '' : 's'}`}
                  className="size-4 rounded"
                  style={{ backgroundColor: heatColor(d.count) }}
                />
              ))}
            </div>
            <div className="mt-4 flex items-center gap-1.5 font-mono text-[11px] text-ink-3">
              Less
              {[0, 1, 2, 3, 5].map((c) => (
                <span
                  key={c}
                  className="size-3 rounded-sm"
                  style={{ backgroundColor: heatColor(c) }}
                />
              ))}
              More
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}

function StatCard({ label, value, accent = false }: { label: string; value: string; accent?: boolean }) {
  return (
    <div
      className={`rounded-xl border p-4 ${
        accent ? 'border-copper/40 bg-copper-050' : 'border-line bg-surface'
      }`}
    >
      <p className="text-xs text-ink-3">{label}</p>
      <p className={`mt-1.5 font-mono text-2xl font-medium tabular-nums ${accent ? 'text-copper' : 'text-ink'}`}>
        {value}
      </p>
    </div>
  )
}
