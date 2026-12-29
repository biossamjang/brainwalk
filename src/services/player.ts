import { addDays, koreanDay, weekday } from '../engine/clock'
import { makeDailyPlan, type History } from '../engine/dailyPlan'
import { newLevel, answerOffer } from '../engine/difficulty'
import { DAILY_V10, gameOf } from '../games/catalog'
import { unseen } from './recent'
import { defOf, maxLevelOf, modesOf } from '../games/registry'
import { openBrainwalk } from '../storage/db'
import { completeSession, getOrCreatePlan, repickPlan, saveAnswer, visit } from '../storage/progress'
import type { GameId, PlayMode, Result, Reward, Run, Session, Settings } from '../types'

const defaults = (userId: string): Settings => ({ userId, bigText: false, sound: false, music: true, call: true, effects: true, buzz: true, tiles: 'classic', mahjong: [], trio: [], water: [], cards: [], noTimeLimit: false, fixLevel: false, favorites: [], practiced: false })
export const database = openBrainwalk()
/** 한 판의 문제 수. 자유 전용 게임은 한 문제가 길어 하나만 낸다. */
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
  /** 판을 골라 하는 게임에서 하다 만 판 */
  kept: Session[]
  /** 일요일이고 아직 시작하지 않아 게임을 직접 고를 수 있는지 */
  canPick: boolean
  /** 일요일에 직접 고른 게임 */
  picked?: GameId[]
}
/** 추천에 쓰는 기록: 최근 두 주의 오답률과 마지막으로 한 날 */
export function historyOf(favorites: GameId[], results: Result[], rewards: Reward[]): History {
  const wrongRate: History['wrongRate'] = {}, lastPlayed: History['lastPlayed'] = {}
  const from = addDays(today(), -14), seen = new Map<GameId, [number, number]>()
  for (const r of results) if (r.day >= from) { const c = seen.get(r.gameId) ?? [0, 0]; seen.set(r.gameId, [c[0] + (r.firstTryCorrect ? 0 : 1), c[1] + 1]) }
  for (const [g, [bad, n]] of seen) wrongRate[g] = bad / n
  for (const r of rewards) if (r.type === 'game') { const g = r.target as GameId; if (r.period > (lastPlayed[g] ?? '')) lastPlayed[g] = r.period }
  return { favorites, wrongRate, lastPlayed }
}
export async function loadSnapshot(): Promise<Snapshot> {
  const db = await database, day = today()
  // 처음이면 이용자 ID를 만든다. 두 탭이 동시에 열려도 하나만 남는다.
  const tx = db.transaction('settings', 'readwrite')
  let settings = (await tx.store.getAll())[0]
  if (!settings) { settings = defaults(newId()); await tx.store.put(settings) }
  else settings = { ...defaults(settings.userId), ...settings } // 새로 생긴 설정은 기본값으로 채운다
  await tx.done
  const { userId } = settings
  const history = historyOf(settings.favorites, await db.getAll('results'), await db.getAll('rewards'))
  const plan = await getOrCreatePlan(db, userId, day, () => makeDailyPlan(day, DAILY_V10, history, Math.random))
  if (settings.practiced) await visit(db, userId, day)
  const [rewards, results, sessions, travel] = await Promise.all([db.getAll('rewards'), db.getAll('results'), db.getAll('sessions'), db.get('travel', userId)])
  const done = rewards.filter(r => r.type === 'game' && r.period === day).map(r => r.target as GameId)
  const resume = sessions.filter(s => s.mode === 'day' && s.day === day && !s.done && !done.includes(s.gameId)).sort((a, b) => b.updatedAt - a.updatedAt)[0]
  const canPick = weekday(day) === 0 && settings.practiced && !done.length && !sessions.some(s => s.mode === 'day' && s.day === day)
  return { day, settings, games: plan.games, done, km: travel?.km ?? 0, rewards, results, resume, kept: sessions.filter(s => s.mode === 'free' && !s.done && defOf(s.gameId).board && (s.run.problem as { stage?: number }).stage) /* 0.13.0 전의 색 물 나누기에는 stage가 없어 이어 할 수 없다 */, canPick, picked: plan.picked }
}
/** 일요일에 고른 두 게임을 앞에 두고 나머지 셋은 평소처럼 추천한다. */
export async function pickSunday(settings: Settings, two: GameId[]): Promise<Snapshot> {
  const db = await database, day = today()
  // 화면을 켜 둔 채 자정을 넘겼으면 새 날의 목록을 그대로 쓴다
  if (weekday(day) === 0) await repickPlan(db, settings.userId, day, two, makeDailyPlan(day, DAILY_V10, historyOf(settings.favorites, await db.getAll('results'), await db.getAll('rewards')), Math.random, two))
  return loadSnapshot()
}
export const newRun = (gameId: GameId, level: number, gameMode: string): Run => {
  const def = defOf(gameId), problem = unseen(gameId, () => def.make(level, Math.random, gameMode), def.key)
  return { level, problem, view: def.start(problem), phase: 'play', tries: 0, offer: 'none' }
}
export async function levelOf(userId: string, gameId: GameId, gameMode: string) {
  return Math.min((await (await database).get('levels', [userId, gameId, gameMode]))?.level ?? 1, maxLevelOf(gameId))
}
/** 모드가 둘인 게임은 지난번에 하지 않은 모드를 낸다. */
async function nextMode(gameId: GameId) {
  const modes = modesOf(gameId)
  if (modes.length === 1) return modes[0]!
  const last = (await (await database).getAll('sessions')).filter(s => s.gameId === gameId).sort((a, b) => b.updatedAt - a.updatedAt)[0]
  return modes.find(m => m !== last?.gameMode)!
}
export async function newSession(userId: string, mode: PlayMode, gameId: GameId, level?: number, chosen?: string): Promise<Session> {
  const gameMode = chosen ?? (await nextMode(gameId))
  const run = newRun(gameId, level ?? (mode === 'practice' ? 1 : await levelOf(userId, gameId, gameMode)), gameMode)
  // 판이 있는 게임은 자유 게임이어도 한 판을 저장해 두고 이어서 한다
  const id = defOf(gameId).board && mode === 'free' ? `${userId}-${gameId}` : newId()
  return { id, userId, mode, gameId, gameMode, day: today(), question: 0, total: mode === 'practice' || !gameOf(gameId).daily ? 1 : QUESTIONS, run, done: false, updatedAt: Date.now() }
}
/** 자유 게임과 연습은 저장하지 않는다. 판이 있는 게임만 예외다. */
export async function saveSession(s: Session) { if (s.mode === 'day' || (s.mode === 'free' && defOf(s.gameId).board)) await (await database).put('sessions', { ...s, updatedAt: Date.now() }) }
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
