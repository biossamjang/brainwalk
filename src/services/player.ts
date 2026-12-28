import { koreanDay } from '../engine/clock'
import { makeDailyPlan } from '../engine/dailyPlan'
import { newLevel, answerOffer } from '../engine/difficulty'
import { DAILY_V01 } from '../games/catalog'
import { defOf, maxLevelOf } from '../games/registry'
import { openBrainwalk } from '../storage/db'
import { completeSession, getOrCreatePlan, saveAnswer, visit } from '../storage/progress'
import type { GameId, PlayMode, Result, Reward, Run, Session, Settings } from '../types'

const defaults = (userId: string): Settings => ({ userId, bigText: false, sound: false, noTimeLimit: false, fixLevel: false, favorites: [], practiced: false })
export const database = openBrainwalk()
export const QUESTIONS = 3
/** crypto.randomUUID는 https에서만 된다. 같은 와이파이의 휴대폰으로 시험할 때를 위해 직접 만든다. */
const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('')

/** 개발 화면에서만 날짜를 넘겨 볼 수 있다. */
const shift = () => (import.meta.env.DEV ? Number(sessionStorage.getItem('bw-day') ?? 0) * 86_400_000 : 0)
export const today = () => koreanDay(Date.now() + shift())

export interface Snapshot {
  day: string; settings: Settings; games: GameId[]; done: GameId[]; km: number
  rewards: Reward[]; results: Result[]
  /** 오늘 하다 만 판 */
  resume?: Session
}
export async function loadSnapshot(): Promise<Snapshot> {
  const db = await database, day = today()
  // 처음이면 이용자 ID를 만든다. 두 탭이 동시에 열려도 하나만 남는다.
  const tx = db.transaction('settings', 'readwrite')
  let settings = (await tx.store.getAll())[0]
  if (!settings) { settings = defaults(newId()); await tx.store.put(settings) }
  await tx.done
  const { userId } = settings
  const plan = await getOrCreatePlan(db, userId, day, () => makeDailyPlan(day, DAILY_V01, { favorites: settings.favorites, wrongRate: {}, lastPlayed: {} }, Math.random))
  if (settings.practiced) await visit(db, userId, day)
  const [rewards, results, sessions, travel] = await Promise.all([db.getAll('rewards'), db.getAll('results'), db.getAll('sessions'), db.get('travel', userId)])
  const done = rewards.filter(r => r.type === 'game' && r.period === day).map(r => r.target as GameId)
  const resume = sessions.filter(s => s.mode === 'day' && s.day === day && !s.done && !done.includes(s.gameId)).sort((a, b) => b.updatedAt - a.updatedAt)[0]
  return { day, settings, games: plan.games, done, km: travel?.km ?? 0, rewards, results, resume }
}
export const newRun = (gameId: GameId, level: number): Run => {
  const def = defOf(gameId), problem = def.make(level, Math.random)
  return { level, problem, view: def.start(problem), phase: 'play', tries: 0, offer: 'none' }
}
export async function levelOf(userId: string, gameId: GameId) {
  return Math.min((await (await database).get('levels', [userId, gameId, 'base']))?.level ?? 1, maxLevelOf(gameId))
}
export async function newSession(userId: string, mode: PlayMode, gameId: GameId, level?: number): Promise<Session> {
  const run = newRun(gameId, level ?? (mode === 'practice' ? 1 : await levelOf(userId, gameId)))
  const id = newId()
  return { id, userId, mode, gameId, gameMode: 'base', day: today(), question: 0, total: mode === 'practice' ? 1 : QUESTIONS, run, done: false, updatedAt: Date.now() }
}
/** 자유 게임과 연습은 저장하지 않는다. */
export async function saveSession(s: Session) { if (s.mode === 'day') await (await database).put('sessions', { ...s, updatedAt: Date.now() }) }
export async function recordFirstTry(s: Session, ok: boolean, hintUsed: boolean, ms: number, fixed: boolean): Promise<Session> {
  if (s.mode !== 'day') return s
  const result: Result = { sessionId: s.id, question: s.question, userId: s.userId, day: s.day, gameId: s.gameId, gameMode: s.gameMode, mode: s.mode, level: s.run.level, firstTryCorrect: ok, hintUsed, ms }
  const offer = await saveAnswer(await database, s, result, maxLevelOf(s.gameId), fixed)
  return { ...s, run: { ...s.run, offer } }
}
export async function replyOffer(s: Session, accept: boolean) {
  const db = await database, key: [string, string, string] = [s.userId, s.gameId, s.gameMode]
  const tx = db.transaction('levels', 'readwrite'), old = (await tx.store.get(key)) ?? newLevel(s.run.level)
  await tx.store.put({ userId: s.userId, gameId: s.gameId, gameMode: s.gameMode, ...answerOffer(old, accept, maxLevelOf(s.gameId)) })
  await tx.done
}
export const finishSession = async (s: Session): Promise<Reward[]> => (s.mode === 'day' ? completeSession(await database, s) : [])
export const saveSettings = async (s: Settings) => { await (await database).put('settings', s) }
