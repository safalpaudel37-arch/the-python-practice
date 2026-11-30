'use client'

import { useActionState, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, Eye, EyeOff } from 'lucide-react'
import { signInAction, signUpAction, type AuthFormState } from '@/lib/auth/actions'
import { Logo } from '@/components/brand/Logo'

const INITIAL: AuthFormState = {}

interface Props {
  initialError?: string
  initialMessage?: string
  initialTab?: 'login' | 'signup'
}

export function LoginClient({ initialError, initialMessage, initialTab = 'login' }: Props) {
  const [tab, setTab] = useState<'login' | 'signup'>(initialTab)
  const [switchedTab, setSwitchedTab] = useState(false)
  const [showPw, setShowPw] = useState(false)
  const [loginState, loginAction, loginPending] = useActionState(signInAction, INITIAL)
  const [signupState, signupAction, signupPending] = useActionState(signUpAction, INITIAL)

  const state = tab === 'login' ? loginState : signupState
  const pending = tab === 'login' ? loginPending : signupPending
  const hasSubmitted = Boolean(state.error || state.message)
  const displayError = state.error ?? (!switchedTab && !hasSubmitted ? initialError : undefined)
  const displayMessage = state.message ?? (!switchedTab && !hasSubmitted ? initialMessage : undefined)

  return (
    <div className="pp-screen grid min-h-[100dvh] lg:grid-cols-[1fr_1.05fr]">
      {/* Left panel */}
      <div className="hidden flex-col justify-between bg-code-bg p-10 lg:flex">
        <Link href="/">
          <Logo dark />
        </Link>
        <div className="max-w-sm">
          <h1 className="text-[34px] font-medium leading-[1.15] tracking-[-0.02em] text-[#ededed]">
            Keep your progress across every device
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-[#a1a1a6]">
            Sign in to sync solved problems, track your daily streak, and appear on the leaderboard.
          </p>
        </div>
        <p className="font-mono text-xs text-[#85858b]">
          Python, JavaScript, and SQL
        </p>
      </div>

      {/* Form panel */}
      <div className="flex items-center justify-center p-6">
        <div className="w-full max-w-[380px]">
          <div className="mb-8 lg:hidden">
            <Link href="/">
              <Logo />
            </Link>
          </div>

          <div className="mb-7 flex gap-6 border-b border-line">
            {(['login', 'signup'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => {
                  setTab(t)
                  setSwitchedTab(true)
                }}
                className={`-mb-px border-b-2 pb-3 text-[15px] font-medium transition-colors duration-150 ${
                  tab === t
                    ? 'border-ink text-ink'
                    : 'border-transparent text-ink-3 hover:text-ink-2'
                }`}
              >
                {t === 'login' ? 'Log in' : 'Sign up'}
              </button>
            ))}
          </div>

          <form key={tab} action={tab === 'login' ? loginAction : signupAction} className="space-y-4">
            {tab === 'signup' && (
              <Field label="Name">
                <input
                  name="name"
                  placeholder="Maya Chen"
                  autoComplete="name"
                  required
                  defaultValue={state.fields?.name ?? ''}
                  className="w-full bg-transparent outline-none placeholder:text-ink-3"
                />
              </Field>
            )}
            <Field label="Email">
              <input
                name="email"
                type="email"
                placeholder="you@email.com"
                autoComplete="email"
                required
                defaultValue={state.fields?.email ?? ''}
                className="w-full bg-transparent outline-none placeholder:text-ink-3"
              />
            </Field>
            <Field label="Password">
              <input
                name="password"
                type={showPw ? 'text' : 'password'}
                placeholder="Password"
                autoComplete={tab === 'login' ? 'current-password' : 'new-password'}
                required
                minLength={tab === 'signup' ? 8 : undefined}
                className="w-full bg-transparent outline-none placeholder:text-ink-3"
              />
              <button
                type="button"
                onClick={() => setShowPw((s) => !s)}
                aria-label={showPw ? 'Hide password' : 'Show password'}
                className="text-ink-3 transition-colors duration-150 hover:text-ink"
              >
                {showPw ? <EyeOff className="size-4" strokeWidth={1.5} /> : <Eye className="size-4" strokeWidth={1.5} />}
              </button>
            </Field>

            {displayError && (
              <div
                role="alert"
                className="pp-shake rounded-lg border border-red/30 bg-red-100 px-3.5 py-2.5 text-sm font-medium text-red"
              >
                {displayError}
              </div>
            )}
            {displayMessage && (
              <div
                role="status"
                className="rounded-lg border border-green/30 bg-green-100 px-3.5 py-2.5 text-sm font-medium text-green"
              >
                {displayMessage}
              </div>
            )}

            <button
              type="submit"
              disabled={pending}
              className="flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-primary text-sm font-medium text-primary-foreground transition-colors duration-150 hover:opacity-90 disabled:opacity-60"
            >
              {pending
                ? tab === 'login'
                  ? 'Signing in…'
                  : 'Creating account…'
                : tab === 'login'
                  ? 'Log in'
                  : 'Create account'}
              {!pending && <ArrowRight className="size-4" strokeWidth={1.5} />}
            </button>
          </form>

          <div className="my-5 flex items-center gap-3 text-xs text-ink-3">
            <span className="h-px flex-1 bg-line" />
            or
            <span className="h-px flex-1 bg-line" />
          </div>

          <Link
            href="/python"
            className="flex h-10 w-full items-center justify-center rounded-lg border border-line-2 bg-surface text-sm font-medium text-ink transition-colors duration-150 hover:bg-surface-2"
          >
            Continue as guest
          </Link>
          <p className="mt-3 text-center text-xs text-ink-3">
            Guest progress is saved on this device only.
          </p>
        </div>
      </div>
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[13px] font-medium text-ink-2">{label}</span>
      <div className="flex h-10 items-center gap-2 rounded-lg border border-line-2 bg-surface px-3 text-sm text-ink transition-colors duration-150 focus-within:border-copper">
        {children}
      </div>
    </label>
  )
}
