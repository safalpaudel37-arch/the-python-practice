'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowRight, Check, Code2, Lightbulb, Play, Terminal, Trophy } from 'lucide-react';
import { Logo } from '@/components/brand/Logo';

export type TopLearner = { handle: string; solved: number; points: number };

const FEATURES = [
  {
    Icon: Play,
    title: 'In-browser execution',
    desc: 'Python (Pyodide), JavaScript, and PostgreSQL (PGlite) run locally in your browser with zero setup.',
  },
  {
    Icon: Code2,
    title: 'Four exercise formats',
    desc: 'Write code from scratch, fill blanks, predict printed output, or debug broken snippets.',
  },
  {
    Icon: Lightbulb,
    title: 'Targeted hints',
    desc: 'After a wrong attempt, request a concise one- or two-sentence nudge without spoiling the solution.',
  },
  {
    Icon: Trophy,
    title: 'Progress and rankings',
    desc: 'Track solved problems across four difficulty tiers, keep your streak, or practice as a guest.',
  },
];

const LANG_CARDS = [
  { name: 'Python', meta: 'Pyodide WASM', href: '/python', live: true },
  { name: 'JavaScript', meta: 'Web Worker', href: '/javascript', live: true },
  { name: 'SQL', meta: 'PGlite Postgres', href: '/sql', live: true },
  { name: 'C', meta: 'Planned', live: false },
  { name: 'PyTorch', meta: 'Planned', live: false },
  { name: 'NumPy', meta: 'Planned', live: false },
];

const LADDER = [
  { n: '01', name: 'Simple', color: 'var(--green)', desc: 'Variables, conditionals, loops, and basic strings.' },
  { n: '02', name: 'Intermediate', color: 'var(--blue)', desc: 'Dictionaries, comprehensions, closures, and joins.' },
  { n: '03', name: 'Hard', color: 'var(--copper)', desc: 'Recursion, state machines, and multi-step queries.' },
  { n: '04', name: 'Expert', color: 'var(--red)', desc: 'Edge cases, performance constraints, and architecture.' },
];

export default function LandingClient({
  problemCount,
  topLearners,
}: {
  problemCount: number;
  topLearners: TopLearner[];
}) {
  const router = useRouter();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (localStorage.getItem('has_interacted')) {
      router.replace('/python');
    } else {
      setReady(true);
    }
  }, [router]);

  if (!ready) return null;

  return (
    <div className="pp-screen min-h-[100dvh] bg-background text-foreground">
      {/* Navigation */}
      <header className="sticky top-0 z-40 border-b border-line bg-background/90 backdrop-blur-sm">
        <div className="mx-auto flex h-14 max-w-[1120px] items-center justify-between px-6">
          <Logo />
          <nav className="flex items-center gap-6">
            <a href="#features" className="hidden text-sm text-ink-2 transition-colors duration-150 hover:text-ink sm:block">
              Features
            </a>
            <a href="#languages" className="hidden text-sm text-ink-2 transition-colors duration-150 hover:text-ink sm:block">
              Languages
            </a>
            <Link href="/leaderboard" className="hidden text-sm text-ink-2 transition-colors duration-150 hover:text-ink sm:block">
              Leaderboard
            </Link>
            <Link href="/login" className="text-sm font-medium text-ink-2 transition-colors duration-150 hover:text-ink">
              Log in
            </Link>
            <Link
              href="/python"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-4 text-[13px] font-medium text-primary-foreground transition-colors duration-150 hover:opacity-90"
            >
              Start practicing
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-[1120px] px-6">
        {/* Hero */}
        <section className="grid items-center gap-12 pb-16 pt-14 lg:grid-cols-[1fr_1.1fr] lg:pb-24 lg:pt-24">
          <div>
            <p className="inline-flex items-center gap-2 font-mono text-xs text-ink-3">
              <span className="size-1.5 rounded-full bg-green" />
              Python, JavaScript, and SQL in the browser
            </p>
            <h1 className="mt-4 text-[38px] font-medium leading-[1.06] tracking-[-0.025em] text-ink md:text-[54px]">
              Practice code with instant verification
            </h1>
            <p className="mt-5 max-w-[34rem] text-[17px] leading-[1.6] text-ink-2">
              Run Python, JavaScript, and SQL directly in your browser. Solve structured problems across four tiers with automatic grading and targeted hints.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/python"
                className="inline-flex h-11 items-center gap-2 rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors duration-150 hover:opacity-90"
              >
                Start practicing
                <ArrowRight className="size-4" strokeWidth={1.5} />
              </Link>
              <Link
                href="/python"
                className="inline-flex h-11 items-center rounded-lg border border-line-2 bg-surface px-5 text-sm font-medium text-ink transition-colors duration-150 hover:bg-surface-2"
              >
                Browse problems
              </Link>
            </div>

            <div className="mt-10 flex flex-wrap gap-10 border-t border-line pt-6">
              <Stat value={problemCount > 0 ? String(problemCount) : '—'} label="Problems" />
              <Stat value="3" label="Live languages" />
              <Stat value="4" label="Question types" />
            </div>
          </div>

          {/* Product preview */}
          <div className="overflow-hidden rounded-2xl border border-line-2 bg-code-bg shadow-[var(--shadow-lg)]">
            <div className="flex h-10 items-center justify-between border-b border-code-line px-4">
              <div className="flex items-center gap-2">
                <Terminal className="size-3.5 text-white/40" strokeWidth={1.5} />
                <span className="font-mono text-xs text-white/60">challenge_01.py</span>
              </div>
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-white/50">
                <span className="size-1.5 rounded-full bg-green" />
                ready
              </span>
            </div>
            <div className="p-5 font-mono text-[13px] leading-[1.8] text-code-ink">
              <CodeLine n={1}>
                <span className="text-[#8ab4f8]">def</span>{' '}
                <span className="text-[#e2c08d]">running_sum</span>(nums):
              </CodeLine>
              <CodeLine n={2}>
                <span className="pl-4 text-[#c58af9]">total</span> = 0
              </CodeLine>
              <CodeLine n={3}>
                <span className="pl-4 text-[#8ab4f8]">return</span>{' '}
                [(total := total + n) <span className="text-[#8ab4f8]">for</span> n{' '}
                <span className="text-[#8ab4f8]">in</span> nums]
              </CodeLine>
              <CodeLine n={4}>&nbsp;</CodeLine>
              <CodeLine n={5}>
                <span className="text-[#e2c08d]">print</span>(running_sum([1, 2, 3, 4]))
              </CodeLine>
            </div>
            <div className="flex items-center justify-between border-t border-code-line bg-black/25 px-5 py-3 font-mono text-xs">
              <span className="text-green">[1, 3, 6, 10]</span>
              <span className="inline-flex items-center gap-1.5 text-white/60">
                <Check className="size-3.5 text-green" strokeWidth={1.75} />
                Passed
              </span>
            </div>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="border-t border-line py-16">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-[28px] font-medium tracking-[-0.015em] text-ink">
              Built for focused practice
            </h2>
            <p className="text-sm text-ink-3">No account required to start</p>
          </div>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map(({ Icon, title, desc }) => (
              <div
                key={title}
                className="rounded-xl border border-line bg-surface p-5"
              >
                <span className="grid size-8 place-items-center rounded-lg bg-surface-2 text-ink-2">
                  <Icon className="size-4" strokeWidth={1.5} />
                </span>
                <h3 className="mt-4 text-[15px] font-medium text-ink">{title}</h3>
                <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-2">{desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Languages */}
        <section id="languages" className="border-t border-line py-16">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-[28px] font-medium tracking-[-0.015em] text-ink">
              Languages
            </h2>
            <span className="text-sm text-ink-3">Three active tracks</span>
          </div>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {LANG_CARDS.map((l) =>
              l.live ? (
                <Link
                  key={l.name}
                  href={l.href!}
                  className="group flex items-center justify-between rounded-xl border border-line bg-surface p-5 transition-colors duration-150 hover:border-line-2 hover:bg-surface-2/40"
                >
                  <div>
                    <p className="text-[15px] font-medium text-ink">{l.name}</p>
                    <p className="mt-0.5 font-mono text-xs text-ink-3">{l.meta}</p>
                  </div>
                  <ArrowRight className="size-4 text-ink-3 transition-colors duration-150 group-hover:text-ink" strokeWidth={1.5} />
                </Link>
              ) : (
                <div
                  key={l.name}
                  className="flex items-center justify-between rounded-xl border border-line bg-surface/50 p-5 opacity-60"
                >
                  <div>
                    <p className="text-[15px] font-medium text-ink-2">{l.name}</p>
                    <p className="mt-0.5 font-mono text-xs text-ink-3">{l.meta}</p>
                  </div>
                </div>
              )
            )}
          </div>
        </section>

        {/* Difficulty ladder */}
        <section className="border-t border-line py-16">
          <h2 className="text-[28px] font-medium tracking-[-0.015em] text-ink">
            Structured by difficulty
          </h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {LADDER.map((t) => (
              <div key={t.name} className="rounded-xl border border-line bg-surface p-5">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs tabular-nums text-ink-3">{t.n}</span>
                  <span className="size-2 rounded-full" style={{ backgroundColor: t.color }} />
                </div>
                <h3 className="mt-3 text-[15px] font-medium text-ink">{t.name}</h3>
                <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-2">{t.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Leaderboard teaser */}
        <section className="border-t border-line py-16">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-[28px] font-medium tracking-[-0.015em] text-ink">
              Top learners
            </h2>
            <Link href="/leaderboard" className="text-sm font-medium text-ink-2 transition-colors duration-150 hover:text-ink">
              View leaderboard
            </Link>
          </div>
          <div className="mt-6 overflow-hidden rounded-xl border border-line bg-surface">
            {topLearners.length === 0 ? (
              <div className="px-6 py-10 text-center">
                <p className="text-sm font-medium text-ink-2">No ranked learners yet</p>
                <p className="mt-1 text-xs text-ink-3">
                  Solve a problem to record the first score.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-line">
                {topLearners.map((l, i) => (
                  <div
                    key={l.handle}
                    className="flex items-center gap-4 px-5 py-3.5"
                  >
                    <span className={`w-5 font-mono text-xs tabular-nums ${i === 0 ? 'font-medium text-copper' : 'text-ink-3'}`}>
                      {i + 1}
                    </span>
                    <span className="grid size-8 place-items-center rounded-full border border-line bg-surface-2 text-xs font-medium text-ink">
                      {l.handle.charAt(0).toUpperCase()}
                    </span>
                    <span className="flex-1 text-sm font-medium text-ink">@{l.handle}</span>
                    <span className="font-mono text-xs tabular-nums text-ink-3">{l.solved} solved</span>
                    <span className="w-20 text-right font-mono text-xs font-medium tabular-nums text-ink">
                      {l.points} pts
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-line py-10 text-xs text-ink-3">
          <span>Programming Learner</span>
          <span>Browser-native Python, JavaScript, and SQL workbook</span>
        </footer>
      </main>
    </div>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div>
      <p className="font-mono text-2xl font-medium tabular-nums text-ink">{value}</p>
      <p className="mt-0.5 text-xs text-ink-3">{label}</p>
    </div>
  );
}

function CodeLine({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <div className="flex">
      <span className="w-6 shrink-0 select-none text-right tabular-nums text-white/25">{n}</span>
      <span className="pl-4">{children}</span>
    </div>
  );
}
