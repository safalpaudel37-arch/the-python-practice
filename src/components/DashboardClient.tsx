'use client';

import { useState, useEffect, useMemo } from 'react';
import { useTheme } from '@/lib/hooks/useTheme';
import Link from 'next/link';
import { ArrowRight, Flame, Moon, Search, Sun, Trophy } from 'lucide-react';
import type { Question, Tier, QuestionStatus, QuestionType } from '@/lib/types';
import type { CurrentUser } from '@/lib/auth/user';
import type { QuestionStats } from '@/lib/tracking';
import { getAllStatuses, getLastSession, clearGuestData } from '@/lib/storage';
import {
  TIER_LABELS,
  TIER_ORDER,
  TIER_COLOR_VAR,
  TIER_SHORT_LABELS,
  TYPE_SHORT_LABELS,
  LANGUAGES,
  SUPPORTED_LANGS,
} from '@/lib/config';
import { formatTopic } from '@/lib/utils';
import { ProgressRing } from '@/components/ui/ProgressRing';
import { Logo } from '@/components/brand/Logo';
import { UserMenu } from '@/components/auth/UserMenu';
import { GuestBanner } from '@/components/auth/GuestBanner';
import StatusBadge from '@/components/sidebar/StatusBadge';

const STATUS_FILTERS: { value: QuestionStatus | null; label: string }[] = [
  { value: null, label: 'All' },
  { value: 'not_started', label: 'Todo' },
  { value: 'attempted', label: 'Attempted' },
  { value: 'solved', label: 'Solved' },
];

const TYPE_FILTERS: { value: QuestionType; label: string }[] = [
  { value: 'write_the_code', label: 'Write code' },
  { value: 'fill_in_the_blank', label: 'Fill blank' },
  { value: 'output_prediction', label: 'Predict output' },
  { value: 'spot_the_bug', label: 'Spot the bug' },
];

interface Props {
  questions: Question[];
  lang?: string;
  dbError?: string;
  user?: CurrentUser | null;
  stats?: Record<string, QuestionStats>;
  serverStatuses?: Record<string, QuestionStatus>;
}

export default function DashboardClient({
  questions,
  lang = 'python',
  dbError,
  user = null,
  stats = {},
  serverStatuses = {},
}: Props) {
  const { isDark, toggle: toggleTheme } = useTheme();
  const [activeTier, setActiveTier] = useState<Tier>('simple');
  const [activeTopic, setActiveTopic] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<QuestionStatus | null>(null);
  const [typeFilter, setTypeFilter] = useState<QuestionType | null>(null);
  const [search, setSearch] = useState('');
  const [statuses, setStatuses] = useState<Record<string, QuestionStatus>>(serverStatuses);
  const [resume, setResume] = useState<{ questionId: string } | null>(null);

  useEffect(() => {
    if (user) {
      clearGuestData();
    } else {
      const local = getAllStatuses();
      setStatuses((prev) => ({ ...local, ...prev }));
    }
    const last = getLastSession();
    if (last?.questionId) {
      setResume({ questionId: last.questionId });
    }
    localStorage.setItem('has_interacted', 'true');
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const langLabel = LANGUAGES.find((l) => l.slug === lang)?.label ?? lang;

  const tierData = useMemo(
    () =>
      TIER_ORDER.map((tier) => {
        const tierQs = questions.filter((q) => q.tier === tier);
        const solved = tierQs.filter((q) => statuses[q.id] === 'solved').length;
        return {
          tier,
          total: tierQs.length,
          solved,
          pct: tierQs.length ? Math.round((solved / tierQs.length) * 100) : 0,
        };
      }),
    [questions, statuses]
  );

  const topics = useMemo(() => {
    const set = new Set<string>();
    questions.filter((q) => q.tier === activeTier).forEach((q) => set.add(q.topic));
    return [...set];
  }, [questions, activeTier]);

  const filtered = useMemo(
    () =>
      questions.filter((q) => {
        if (q.tier !== activeTier) return false;
        if (activeTopic && q.topic !== activeTopic) return false;
        if (typeFilter && q.type !== typeFilter) return false;
        if (statusFilter && (statuses[q.id] ?? 'not_started') !== statusFilter) return false;
        if (search) {
          const s = search.toLowerCase();
          if (
            !q.question.toLowerCase().includes(s) &&
            !q.id.toLowerCase().includes(s) &&
            !q.topic.toLowerCase().includes(s)
          )
            return false;
        }
        return true;
      }),
    [questions, activeTier, activeTopic, typeFilter, statusFilter, search, statuses]
  );

  const totalSolved = questions.filter((q) => statuses[q.id] === 'solved').length;
  const overallPct = questions.length ? Math.round((totalSolved / questions.length) * 100) : 0;
  const hasFilters = activeTopic !== null || statusFilter !== null || typeFilter !== null || search !== '';
  const resumeQuestion = resume ? questions.find((q) => q.id === resume.questionId) : null;
  const nextUnsolved = useMemo(
    () =>
      questions.find((q) => q.tier === activeTier && statuses[q.id] !== 'solved') ??
      questions.find((q) => statuses[q.id] !== 'solved') ??
      questions[0] ??
      null,
    [questions, activeTier, statuses]
  );

  const clearFilters = () => {
    setActiveTopic(null);
    setStatusFilter(null);
    setTypeFilter(null);
    setSearch('');
  };

  return (
    <div className="pp-screen min-h-[100dvh] bg-background text-foreground">
      {/* Top bar */}
      <header className="sticky top-0 z-40 border-b border-line bg-background/90 backdrop-blur-sm">
        <div className="mx-auto flex h-14 max-w-[1280px] items-center gap-4 px-4 md:px-8">
          <Link href="/" className="shrink-0">
            <Logo />
          </Link>

          <nav className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {LANGUAGES.map(({ slug, label, live }) =>
              live ? (
                <Link
                  key={slug}
                  href={`/${slug}`}
                  className={`shrink-0 rounded-lg px-3 py-1.5 text-[13px] font-medium transition-colors duration-150 ${
                    lang === slug
                      ? 'bg-surface-2 text-ink'
                      : 'text-ink-2 hover:bg-surface-2/60 hover:text-ink'
                  }`}
                >
                  {label}
                </Link>
              ) : (
                <span
                  key={slug}
                  className="shrink-0 px-3 py-1.5 text-[13px] text-ink-3"
                >
                  {label}
                </span>
              )
            )}
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <Link
              href="/leaderboard"
              className="hidden h-8 items-center gap-1.5 rounded-lg px-2.5 text-[13px] font-medium text-ink-2 transition-colors duration-150 hover:bg-surface-2 hover:text-ink sm:inline-flex"
            >
              <Trophy className="size-4" strokeWidth={1.5} />
              Leaderboard
            </Link>
            <button
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="grid size-8 shrink-0 place-items-center rounded-lg border border-line bg-surface text-ink-2 transition-colors duration-150 hover:bg-surface-2 hover:text-ink"
            >
              {isDark ? (
                <Sun className="size-4" strokeWidth={1.5} />
              ) : (
                <Moon className="size-4" strokeWidth={1.5} />
              )}
            </button>
            <UserMenu user={user} />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1280px] px-4 pb-20 md:px-8">
        {!SUPPORTED_LANGS.has(lang) || dbError ? (
          <div className="flex min-h-[60vh] items-center justify-center">
            {dbError ? (
              <div className="space-y-2 text-center">
                <p className="text-lg font-medium text-ink">Database not ready</p>
                <p className="text-sm text-ink-2">{dbError}</p>
              </div>
            ) : (
              <div className="space-y-2 text-center">
                <p className="text-2xl font-medium text-ink">
                  {langLabel} — Coming soon
                </p>
                <p className="text-sm text-ink-2">Exercises for this track are not published yet.</p>
              </div>
            )}
          </div>
        ) : (
          <>
            {!user && (
              <div className="mt-6">
                <GuestBanner />
              </div>
            )}

            {/* Page header */}
            <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
              <div>
                <h1 className="text-[28px] font-medium leading-tight tracking-[-0.015em] text-ink">
                  {langLabel} problems
                </h1>
                <p className="mt-1 text-sm text-ink-2 tabular-nums">
                  {totalSolved} of {questions.length} solved
                </p>
              </div>

              {(resumeQuestion ?? nextUnsolved) && (
                <Link
                  href={`/compiler/${(resumeQuestion ?? nextUnsolved)!.id}`}
                  className="inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-4 text-[13px] font-medium text-primary-foreground transition-colors duration-150 hover:opacity-90"
                >
                  <span>
                    {resumeQuestion ? `Resume ${resumeQuestion.id}` : `Start ${nextUnsolved!.id}`}
                  </span>
                  <ArrowRight className="size-4" strokeWidth={1.5} />
                </Link>
              )}
            </div>

            {/* Tier selector */}
            <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
              {tierData.map(({ tier, total, solved, pct }) => {
                const selected = activeTier === tier;
                const color = TIER_COLOR_VAR[tier];
                return (
                  <button
                    key={tier}
                    onClick={() => {
                      setActiveTier(tier);
                      setActiveTopic(null);
                    }}
                    className={`flex flex-col gap-2.5 rounded-xl border p-4 text-left transition-colors duration-150 ${
                      selected
                        ? 'border-line-2 bg-surface shadow-[var(--shadow-sm)]'
                        : 'border-line bg-surface/60 hover:bg-surface'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2 text-sm font-medium text-ink">
                        <span
                          className="size-2 rounded-full"
                          style={{ backgroundColor: color }}
                        />
                        <span className="md:hidden">{TIER_SHORT_LABELS[tier]}</span>
                        <span className="hidden md:inline">{TIER_LABELS[tier]}</span>
                      </span>
                      <span className="font-mono text-xs tabular-nums text-ink-3">
                        {solved}/{total}
                      </span>
                    </div>
                    <div className="h-1 overflow-hidden rounded-full bg-surface-2">
                      <div
                        className="h-full rounded-full transition-[width] duration-300"
                        style={{ width: `${pct}%`, backgroundColor: color }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Mobile compact progress strip */}
            <div className="mt-4 flex items-center gap-4 rounded-xl border border-line bg-surface p-4 lg:hidden">
              <ProgressRing size={48} stroke={4} pct={overallPct} color="var(--copper)">
                <span className="font-mono text-[11px] font-medium tabular-nums">{overallPct}%</span>
              </ProgressRing>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium tabular-nums text-ink">
                  {totalSolved} / {questions.length} solved
                </p>
                {user ? (
                  <p className="mt-0.5 flex items-center gap-1 text-xs tabular-nums text-ink-3">
                    <Flame className="size-3.5 text-copper" strokeWidth={1.5} />
                    {user.currentStreak}-day streak · best {user.bestStreak}
                  </p>
                ) : (
                  <p className="mt-0.5 text-xs text-ink-3">Saved on this device</p>
                )}
              </div>
            </div>

            {/* Main content + right rail */}
            <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_272px]">
              {/* Left: filter bar + problem list */}
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <label className="flex h-9 min-w-44 flex-1 items-center gap-2 rounded-lg border border-line-2 bg-surface px-3 text-[13px] transition-colors duration-150 focus-within:border-copper">
                    <Search className="size-4 shrink-0 text-ink-3" strokeWidth={1.5} />
                    <input
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search"
                      className="w-full bg-transparent text-ink outline-none placeholder:text-ink-3"
                    />
                  </label>

                  <div className="flex h-9 items-center gap-0.5 rounded-lg border border-line bg-surface-2 p-1">
                    {STATUS_FILTERS.map(({ value, label }) => (
                      <button
                        key={label}
                        onClick={() => setStatusFilter(value)}
                        className={`h-7 rounded-md px-2.5 text-xs font-medium transition-colors duration-150 ${
                          statusFilter === value
                            ? 'bg-surface text-ink shadow-[var(--shadow-sm)]'
                            : 'text-ink-2 hover:text-ink'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  <select
                    aria-label="Filter by topic"
                    value={activeTopic ?? ''}
                    onChange={(e) => setActiveTopic(e.target.value || null)}
                    className="h-9 rounded-lg border border-line-2 bg-surface px-2.5 text-xs font-medium text-ink-2 outline-none transition-colors duration-150 focus:border-copper"
                  >
                    <option value="">All topics</option>
                    {topics.map((t) => (
                      <option key={t} value={t}>
                        {formatTopic(t)}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label="Filter by type"
                    value={typeFilter ?? ''}
                    onChange={(e) => setTypeFilter((e.target.value as QuestionType) || null)}
                    className="h-9 rounded-lg border border-line-2 bg-surface px-2.5 text-xs font-medium text-ink-2 outline-none transition-colors duration-150 focus:border-copper"
                  >
                    <option value="">All types</option>
                    {TYPE_FILTERS.map(({ value, label }) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>

                  {hasFilters && (
                    <button
                      onClick={clearFilters}
                      className="h-9 px-2 text-xs font-medium text-copper transition-colors duration-150 hover:text-copper-600"
                    >
                      Clear
                    </button>
                  )}
                </div>

                {/* Problem table/list */}
                <div className="mt-4 overflow-hidden rounded-xl border border-line bg-surface">
                  {filtered.length === 0 ? (
                    <div className="px-6 py-12 text-center">
                      <p className="text-sm font-medium text-ink">No matching questions</p>
                      <p className="mt-1 text-xs text-ink-3">
                        Adjust your search or filter selections.
                      </p>
                      <button
                        onClick={clearFilters}
                        className="mt-4 h-8 rounded-lg border border-line-2 px-3 text-xs font-medium text-ink transition-colors duration-150 hover:bg-surface-2"
                      >
                        Reset filters
                      </button>
                    </div>
                  ) : (
                    <div className="divide-y divide-line">
                      {filtered.map((q) => {
                        const status = statuses[q.id] ?? 'not_started';
                        const st = stats[q.id];
                        return (
                          <Link
                            key={q.id}
                            href={`/compiler/${q.id}`}
                            className="group flex items-center gap-3 px-4 py-3 transition-colors duration-150 hover:bg-surface-2/50"
                          >
                            <StatusBadge status={status} iconOnly className="w-4 shrink-0 justify-center" />
                            <span className="w-12 shrink-0 font-mono text-xs tabular-nums text-ink-3 group-hover:text-copper">
                              {q.id}
                            </span>
                            <span className="min-w-0 flex-1 truncate text-sm text-ink">
                              {q.question.split('\n')[0]}
                            </span>
                            <span className="hidden shrink-0 text-xs text-ink-3 md:inline">
                              {formatTopic(q.topic)}
                            </span>
                            <span className="hidden w-24 shrink-0 text-right text-xs text-ink-3 sm:inline">
                              {TYPE_SHORT_LABELS[q.type] ?? q.type}
                            </span>
                            <span className="w-10 shrink-0 text-right font-mono text-xs tabular-nums text-ink-3">
                              {st && st.attempts > 0 ? `${st.solveRate}%` : '—'}
                            </span>
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Right rail */}
              <aside className="hidden lg:block">
                <div className="sticky top-20 flex flex-col gap-4">
                  <div className="rounded-xl border border-line bg-surface p-5">
                    <p className="text-xs font-medium text-ink-3">Overall progress</p>
                    <div className="mt-4 flex items-center gap-4">
                      <ProgressRing size={64} stroke={5} pct={overallPct} color="var(--copper)">
                        <span className="font-mono text-xs font-medium tabular-nums text-ink">
                          {overallPct}%
                        </span>
                      </ProgressRing>
                      <div>
                        <p className="font-mono text-xl font-medium tabular-nums text-ink">
                          {totalSolved}
                          <span className="text-sm text-ink-3"> / {questions.length}</span>
                        </p>
                        <p className="text-xs text-ink-3">Problems solved</p>
                      </div>
                    </div>
                  </div>

                  {user && (
                    <div className="flex items-center gap-3 rounded-xl border border-line bg-surface p-5">
                      <span className="grid size-9 place-items-center rounded-lg bg-copper-050 text-copper">
                        <Flame className="size-4" strokeWidth={1.5} />
                      </span>
                      <div>
                        <p className="font-mono text-lg font-medium tabular-nums leading-none text-ink">
                          {user.currentStreak} day{user.currentStreak === 1 ? '' : 's'}
                        </p>
                        <p className="mt-1 text-xs tabular-nums text-ink-3">
                          Best streak: {user.bestStreak}
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="rounded-xl border border-line bg-surface p-5">
                    <p className="text-xs font-medium text-ink-3">By difficulty</p>
                    <div className="mt-4 flex flex-col gap-3">
                      {tierData.map(({ tier, total, solved, pct }) => (
                        <div key={tier}>
                          <div className="mb-1.5 flex items-center justify-between text-xs">
                            <span className="font-medium text-ink-2">
                              {TIER_LABELS[tier]}
                            </span>
                            <span className="font-mono tabular-nums text-ink-3">
                              {solved}/{total}
                            </span>
                          </div>
                          <div className="h-1.5 overflow-hidden rounded-full bg-surface-2">
                            <div
                              className="h-full rounded-full transition-[width] duration-300"
                              style={{
                                width: `${pct}%`,
                                backgroundColor: TIER_COLOR_VAR[tier],
                              }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </aside>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
