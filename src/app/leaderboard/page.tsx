import Link from 'next/link'
import { ArrowLeft, Crown, Flag, Flame } from 'lucide-react'
import { getCurrentUser } from '@/lib/auth/user'
import { blockAdmins } from '@/lib/auth/admin'
import { LANG_LABEL } from '@/lib/config'
import {
  getLeaderboard,
  type LeaderboardLanguage,
  type LeaderboardRow,
  type Timeframe,
} from '@/lib/leaderboard'
import { Logo } from '@/components/brand/Logo'
import { UserMenu } from '@/components/auth/UserMenu'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ searchParams }: Props) {
  const params = await searchParams
  const label = params.lang ? LANG_LABEL[params.lang] : null
  return {
    title: label
      ? `${label} Leaderboard — Programming Learner`
      : 'Leaderboard — Programming Learner',
  }
}

const LANG_TABS: { value: LeaderboardLanguage | undefined; label: string; param: string }[] = [
  { value: undefined, label: 'All', param: '' },
  { value: 'python', label: 'Python', param: 'python' },
  { value: 'javascript', label: 'JavaScript', param: 'javascript' },
  { value: 'sql', label: 'SQL', param: 'sql' },
]

const TIME_TABS: { value: Timeframe; label: string }[] = [
  { value: 'all', label: 'All-time' },
  { value: 'week', label: 'This week' },
  { value: 'month', label: 'This month' },
]

const PODIUM_HEIGHT = [104, 76, 56]

const GRID = 'grid grid-cols-[36px_1fr_64px_64px_56px_60px] items-center gap-2 sm:grid-cols-[44px_1fr_80px_72px_64px_68px]'

interface Props {
  searchParams: Promise<{ lang?: string; time?: string }>
}

export default async function LeaderboardPage({ searchParams }: Props) {
  await blockAdmins()
  const params = await searchParams
  const lang = LANG_TABS.find((t) => t.param === (params.lang ?? ''))?.value
  const time: Timeframe = TIME_TABS.some((t) => t.value === params.time)
    ? (params.time as Timeframe)
    : 'week'

  const [rows, user] = await Promise.all([
    getLeaderboard({ language: lang, timeframe: time }),
    getCurrentUser(),
  ])

  const you = user ? rows.find((r) => r.userId === user.id) : undefined
  const showPodium = rows.length >= 3
  const podium = showPodium ? rows.slice(0, 3) : []
  const rest = showPodium ? rows.slice(3) : rows
  const timeWord = time === 'week' ? 'this week' : time === 'month' ? 'this month' : 'all-time'

  const href = (l: string, t: Timeframe) =>
    `/leaderboard?${new URLSearchParams({ ...(l ? { lang: l } : {}), time: t }).toString()}`
  const dashboardHref = `/${lang ?? 'python'}`

  return (
    <div className="pp-screen min-h-[100dvh] bg-background text-foreground">
      <header className="sticky top-0 z-40 border-b border-line bg-background/90 backdrop-blur-sm">
        <div className="mx-auto flex h-14 max-w-[880px] items-center justify-between px-4 sm:px-8">
          <div className="flex items-center gap-4">
            <Link href="/">
              <Logo />
            </Link>
            <Link
              href={dashboardHref}
              className="inline-flex items-center gap-1.5 text-[13px] text-ink-2 transition-colors duration-150 hover:text-ink"
            >
              <ArrowLeft className="size-3.5" strokeWidth={1.5} />
              Problems
            </Link>
          </div>
          <UserMenu user={user} />
        </div>
      </header>

      <main className="mx-auto max-w-[880px] px-4 pb-20 sm:px-8">
        <div className="mt-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-[28px] font-medium tracking-[-0.015em] text-ink">
              {lang ? `${LANG_LABEL[lang]} leaderboard` : 'Leaderboard'}
            </h1>
            <p className="mt-1 text-sm tabular-nums text-ink-2">
              {rows.length} learner{rows.length === 1 ? '' : 's'} ranked {timeWord}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-line bg-surface-2 p-1">
              {LANG_TABS.map((t) => (
                <Link
                  key={t.label}
                  href={href(t.param, time)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors duration-150 ${
                    (lang ?? '') === (t.value ?? '')
                      ? 'bg-surface text-ink shadow-[var(--shadow-sm)]'
                      : 'text-ink-2 hover:text-ink'
                  }`}
                >
                  {t.label}
                </Link>
              ))}
            </div>
            <div className="inline-flex rounded-lg border border-line bg-surface-2 p-1">
              {TIME_TABS.map((t) => (
                <Link
                  key={t.value}
                  href={href(lang ? LANG_TABS.find((l) => l.value === lang)!.param : '', t.value)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors duration-150 ${
                    time === t.value
                      ? 'bg-surface text-ink shadow-[var(--shadow-sm)]'
                      : 'text-ink-2 hover:text-ink'
                  }`}
                >
                  {t.label}
                </Link>
              ))}
            </div>
          </div>
        </div>

        {rows.length === 0 ? (
          <div className="mt-10 rounded-xl border border-dashed border-line-2 py-14 text-center">
            <Flag className="mx-auto size-6 text-ink-3" strokeWidth={1.5} />
            <p className="mt-3 text-base font-medium text-ink">No entries yet</p>
            <p className="mt-1 text-sm text-ink-2">
              Solve a problem to claim the first spot.
            </p>
            <Link
              href={dashboardHref}
              className="mt-5 inline-flex h-9 items-center rounded-lg bg-primary px-4 text-[13px] font-medium text-primary-foreground transition-colors duration-150 hover:opacity-90"
            >
              Start practicing
            </Link>
          </div>
        ) : (
          <>
            {/* Podium */}
            {podium.length > 0 && (
              <div className="mt-10 flex items-end justify-center gap-4">
                {[1, 0, 2].map((idx) => {
                  const r = podium[idx]
                  const first = idx === 0
                  return (
                    <div key={r.userId} className="flex w-28 flex-col items-center sm:w-36">
                      {first && (
                        <Crown className="mb-1.5 size-4 text-copper" strokeWidth={1.5} />
                      )}
                      <span
                        className={`grid size-11 place-items-center rounded-full border text-base font-medium ${
                          first
                            ? 'border-copper/40 bg-copper-050 text-copper'
                            : 'border-line-2 bg-surface text-ink'
                        }`}
                      >
                        {r.handle.charAt(0).toUpperCase()}
                      </span>
                      <span
                        className={`mt-2 max-w-full truncate text-sm font-medium ${
                          first ? 'text-copper' : 'text-ink'
                        }`}
                      >
                        @{r.handle}
                      </span>
                      <span className="font-mono text-xs tabular-nums text-ink-3">
                        {r.points} pts
                      </span>
                      <div
                        className={`mt-2.5 w-full rounded-t-xl border border-b-0 ${
                          first
                            ? 'border-copper/40 bg-copper-050'
                            : 'border-line bg-surface'
                        }`}
                        style={{ height: PODIUM_HEIGHT[idx] }}
                      >
                        <span className="block pt-2 text-center font-mono text-sm font-medium tabular-nums text-ink-2">
                          {idx + 1}
                        </span>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}

            {/* Table */}
            {rest.length > 0 && (
              <div className="mt-8 overflow-hidden rounded-xl border border-line bg-surface">
                <div
                  className={`${GRID} border-b border-line px-4 py-2.5 text-xs font-medium text-ink-3`}
                >
                  <span>#</span>
                  <span>Learner</span>
                  <span className="text-right">Solved</span>
                  <span className="text-right">Points</span>
                  <span className="text-right">Accuracy</span>
                  <span className="text-right">Streak</span>
                </div>
                <div className="divide-y divide-line">
                  {rest.map((r: LeaderboardRow) => {
                    const isYou = user && r.userId === user.id
                    return (
                      <div
                        key={r.userId}
                        className={`${GRID} px-4 py-3 transition-colors duration-150 hover:bg-surface-2/40 ${
                          isYou ? 'bg-copper-050/60' : ''
                        }`}
                      >
                        <span className="font-mono text-xs tabular-nums text-ink-3">{r.rank}</span>
                        <span className="flex min-w-0 items-center gap-2.5">
                          <span className="grid size-7 shrink-0 place-items-center rounded-full border border-line bg-surface-2 text-xs font-medium text-ink">
                            {r.handle.charAt(0).toUpperCase()}
                          </span>
                          <span className="truncate text-[13.5px] font-medium text-ink">
                            @{r.handle}
                            {isYou && <span className="ml-1.5 text-xs text-copper">you</span>}
                          </span>
                        </span>
                        <span className="text-right font-mono text-xs tabular-nums text-ink-2">
                          {r.solved}
                        </span>
                        <span className="text-right font-mono text-xs font-medium tabular-nums text-ink">
                          {r.points}
                        </span>
                        <span className="text-right font-mono text-xs tabular-nums text-ink-2">
                          {r.accuracy}%
                        </span>
                        <span className="inline-flex items-center justify-end gap-1 font-mono text-xs tabular-nums text-copper">
                          <Flame className="size-3" strokeWidth={1.5} />
                          {r.streak}
                        </span>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Pinned "you" row */}
            {user && !you && (
              <div className="mt-4 rounded-xl border border-line bg-surface px-4 py-3 text-center text-[13px] text-ink-2">
                @{user.handle} has no attempts {timeWord} yet.
              </div>
            )}
            {you && you.rank > 3 && (
              <div
                className={`${GRID} mt-4 rounded-xl border border-copper/40 bg-copper-050 px-4 py-3 text-ink`}
              >
                <span className="font-mono text-xs font-medium tabular-nums text-copper">{you.rank}</span>
                <span className="text-[13.5px] font-medium">You · @{you.handle}</span>
                <span className="text-right font-mono text-xs tabular-nums">{you.solved}</span>
                <span className="text-right font-mono text-xs font-medium tabular-nums">{you.points}</span>
                <span className="text-right font-mono text-xs tabular-nums">{you.accuracy}%</span>
                <span className="inline-flex items-center justify-end gap-1 font-mono text-xs tabular-nums text-copper">
                  <Flame className="size-3" strokeWidth={1.5} />
                  {you.streak}
                </span>
              </div>
            )}
          </>
        )}

        {!user && (
          <div className="mt-8 text-center">
            <Link
              href="/login"
              className="inline-flex h-10 items-center rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors duration-150 hover:opacity-90"
            >
              Sign in to compete
            </Link>
          </div>
        )}
      </main>
    </div>
  )
}
