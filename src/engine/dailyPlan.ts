import type { Day, GameId } from '../types'
import { weekday } from './clock'
import { pick, type Rng } from './random'

const THEME: Record<number, GameId[]> = {
  1: ['G02', 'G04', 'G03'], 2: ['G02', 'G04', 'G03'],
  3: ['G05', 'G06', 'G08', 'G09', 'G13'], 4: ['G05', 'G06', 'G08', 'G09', 'G13'],
  5: ['G01', 'G07', 'G04'], 6: ['G01', 'G07', 'G04'],
}
export interface History {
  favorites: GameId[]
  /** 최근 오답률 0~1. 기록이 없으면 넣지 않는다. */
  wrongRate: Partial<Record<GameId, number>>
  lastPlayed: Partial<Record<GameId, Day>>
}
/** 기획안 04장. 서로 다른 다섯 종을 고른다. 일요일에는 이용자가 고른 두 종을 sunday로 넘긴다. */
export function makeDailyPlan(day: Day, pool: GameId[], h: History, r: Rng, sunday: GameId[] = []): GameId[] {
  const out: GameId[] = []
  const left = () => pool.filter(g => !out.includes(g))
  const add = (g?: GameId) => { if (out.length < 5) { const v = g ?? pick(left(), 1, r)[0]; if (v) out.push(v) } }

  const theme = weekday(day) === 0 ? [...new Set(sunday)] : pick(THEME[weekday(day)]!.filter(g => pool.includes(g)), 2, r)
  theme.filter(g => pool.includes(g)).slice(0, 2).forEach(add)
  while (out.length < 2) add()

  add(pick(left().filter(g => h.favorites.includes(g)), 1, r)[0])
  add(left().filter(g => (h.wrongRate[g] ?? 0) > 0).sort((a, b) => h.wrongRate[b]! - h.wrongRate[a]!)[0])
  add(left().filter(g => h.lastPlayed[g]).sort((a, b) => h.lastPlayed[a]!.localeCompare(h.lastPlayed[b]!))[0])
  while (out.length < Math.min(5, pool.length)) add()
  return out
}
