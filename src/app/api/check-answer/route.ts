import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth/user'
import { recordAttempt } from '@/lib/tracking'
import { getClientIp, makeRateLimiter } from '@/lib/api/rate-limit'
import { checkAnswerServer, findQuestionType } from '@/lib/answer-check'
import { PREDICTION_TYPES } from '@/lib/question-schema'
import type { Language } from '@/lib/types'

const LANGUAGES = new Set(['python', 'javascript', 'sql'])

const checkRateLimit = makeRateLimiter(30)
const MAX_ANSWER_LENGTH = 10_000
const MAX_CODE_LENGTH = 1_048_576
const MAX_QUESTION_ID_LENGTH = 100

export async function POST(req: NextRequest) {
  const ip = getClientIp(req)

  if (!checkRateLimit(ip)) {
    return NextResponse.json(
      { error: 'Too many requests' },
      { status: 429, headers: { 'Retry-After': '60' } }
    )
  }

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }

  const { questionId, userAnswer, userCode, language, correct: clientCorrect } =
    (body as {
      questionId?: unknown
      userAnswer?: unknown
      userCode?: unknown
      language?: unknown
      correct?: unknown
    }) ?? {}

  if (typeof questionId !== 'string' || questionId.length === 0 || questionId.length > MAX_QUESTION_ID_LENGTH) {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }

  if (typeof language !== 'string' || !LANGUAGES.has(language)) {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }

  if (userCode !== undefined && (typeof userCode !== 'string' || userCode.length > MAX_CODE_LENGTH)) {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }

  // Client-checked types (non-prediction JS and SQL) supply `correct` directly;
  // Python and all prediction questions must go through server verification.
  let correct: boolean
  if (typeof clientCorrect === 'boolean') {
    if (language === 'python') {
      return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
    }

    try {
      const qType = await findQuestionType(questionId, language as Language)
      if (!qType || PREDICTION_TYPES.has(qType)) {
        return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
      }
    } catch (err) {
      console.error('[check-answer]', err)
      return NextResponse.json({ error: 'Could not verify answer' }, { status: 500 })
    }

    correct = clientCorrect
  } else {
    if (typeof userAnswer !== 'string' || userAnswer.length > MAX_ANSWER_LENGTH) {
      return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
    }

    try {
      correct = await checkAnswerServer(questionId, userAnswer, language as Language, userCode)
    } catch (err) {
      console.error('[check-answer]', err)
      return NextResponse.json({ error: 'Could not verify answer' }, { status: 500 })
    }
  }

  const user = await getCurrentUser()
  const reward = await recordAttempt({
    userId: user?.id ?? null,
    questionId,
    language,
    correct,
  })

  return NextResponse.json({ correct, reward })
}
