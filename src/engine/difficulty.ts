import type { LevelHint, LevelState } from '../types'
export const newLevel = (level = 1): LevelState => ({ level, recent: [], wrongStreak: 0 })

/**
 * 기획안 05장. 문제마다 첫 시도 결과로 한 번만 부른다.
 * 한 문제로 두 단계가 내려가지 않는다.
 */
export function applyFirstTry(s: LevelState, correct: boolean, fixed = false): { state: LevelState; hint: LevelHint } {
  if (fixed) return { state: s, hint: 'none' }
  const down = (wrongStreak: number) => ({ state: { level: s.level - 1, recent: [], wrongStreak }, hint: 'down' as const })
  const wrongStreak = correct ? 0 : s.wrongStreak + 1
  if (wrongStreak >= 3) return { state: { ...s, wrongStreak: 0 }, hint: 'offerRest' }
  if (wrongStreak === 2) return s.level > 1 ? down(2) : { state: { ...s, recent: [], wrongStreak }, hint: 'moreHint' }

  const recent = [...s.recent, correct].slice(-5)
  const state = { ...s, recent, wrongStreak }
  if (recent.length < 5) return { state, hint: 'none' }
  const right = recent.filter(Boolean).length
  if (right === 5) return { state, hint: 'offerUp' }
  if (right === 4) return { state, hint: 'none' }
  if (right === 3) return { state, hint: 'moreHint' }
  return s.level > 1 ? down(wrongStreak) : { state: { ...state, recent: [] }, hint: 'moreHint' }
}
/** 승급 제안에 대한 답. 거절해도 평가 구간을 새로 시작해 바로 다시 묻지 않는다. */
export const answerOffer = (s: LevelState, accept: boolean, max: number): LevelState =>
  ({ level: accept ? Math.min(max, s.level + 1) : s.level, recent: [], wrongStreak: 0 })
