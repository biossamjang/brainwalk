import type { DailyPlan, Day, GameId, LevelHint, LevelState, Result, Reward, RewardType, Session } from '../types'
import { addDays, weekStart } from '../engine/clock'
import { applyFirstTry, newLevel } from '../engine/difficulty'
import { reached } from '../engine/travel'
import type { DB } from './db'

/** 하루 계획은 처음 만든 것을 그대로 쓴다. 두 탭이 동시에 만들어도 하나만 남는다. */
export async function getOrCreatePlan(db: DB, userId: string, day: Day, make: () => GameId[]): Promise<DailyPlan> {
  const tx = db.transaction('dailyPlan', 'readwrite')
  let plan = await tx.store.get([userId, day])
  if (!plan) { plan = { userId, day, games: make() }; await tx.store.put(plan) }
  await tx.done
  return plan
}

/** 일요일에 고른 두 게임으로 오늘의 목록을 바꾼다. 다른 탭에서라도 이미 시작했으면 바꾸지 않고 지금 목록을 돌려준다. */
export async function repickPlan(db: DB, userId: string, day: Day, picked: GameId[], games: GameId[]): Promise<DailyPlan | undefined> {
  const tx = db.transaction(['dailyPlan', 'sessions', 'rewards'], 'readwrite'), plans = tx.objectStore('dailyPlan')
  const begun = (await tx.objectStore('sessions').getAll()).some(s => s.mode === 'day' && s.day === day) || (await tx.objectStore('rewards').getAll()).some(r => r.type === 'game' && r.period === day)
  if (!begun) await plans.put({ userId, day, games, picked })
  const plan = await plans.get([userId, day])
  await tx.done
  return plan
}

/** 실패하면 트랜잭션 전체를 취소하고 오류를 알린다. */
async function whole<T>(tx: { abort(): void; done: Promise<void> }, work: () => Promise<T>): Promise<T> {
  try { const v = await work(); await tx.done; return v }
  catch (e) { try { tx.abort() } catch { /* 이미 취소됨 */ } await tx.done.catch(() => {}); throw e }
}

const open = (db: DB) => db.transaction(['sessions', 'dailyPlan', 'rewards', 'travel'], 'readwrite')
/**
 * 보상은 모두 이 함수로 지급한다. 같은 [이용자, 종류, 기간, 대상]은 한 번만 들어가고,
 * 거리와 도시 도착까지 하나의 트랜잭션에서 끝난다.
 */
async function giver(tx: ReturnType<typeof open>, userId: string) {
  const rewards = tx.objectStore('rewards'), given: Reward[] = []
  const travel = (await tx.objectStore('travel').get(userId)) ?? { userId, round: 1, km: 0 }
  const give = async (type: RewardType, period: string, target: string, km = 0, item = '') => {
    if (await rewards.get([userId, type, period, target])) return
    const r: Reward = { userId, type, period, target, km, item, at: Date.now() }
    await rewards.add(r); given.push(r); travel.km += km
  }
  /** 모든 거리를 더한 뒤 마지막에 한 번 부른다. */
  const arrive = async () => {
    await tx.objectStore('travel').put(travel)
    for (const s of reached(travel.km)) await give(s.kind, `round${travel.round}`, s.id, 0, s.item)
  }
  return { give, arrive, given, rewards }
}

export async function visit(db: DB, userId: string, day: Day): Promise<Reward[]> {
  const tx = open(db)
  return whole(tx, async () => {
    const g = await giver(tx, userId)
    await g.give('visit', day, 'app', 1)
    await g.arrive()
    return g.given
  })
}

/** 문제의 첫 시도 결과, 단계 변화, 진행 상태를 함께 저장한다. */
export async function saveAnswer(db: DB, session: Session, result: Result, max: number, fixed: boolean): Promise<LevelHint> {
  const tx = db.transaction(['sessions', 'results', 'levels'], 'readwrite')
  return whole(tx, async () => {
    const { userId, gameId, gameMode } = result
    // 다른 탭에서 이미 기록한 문제면 난이도에 두 번 반영하지 않는다
    const seen = await tx.objectStore('results').get([result.sessionId, result.question])
    let hint: LevelHint = 'none'
    if (!seen) {
      const old: LevelState = (await tx.objectStore('levels').get([userId, gameId, gameMode])) ?? newLevel()
      const a = applyFirstTry(old, result.firstTryCorrect, fixed)
      if (a.hint === 'offerUp' && a.state.level >= max) a.state = newLevel(a.state.level)
      else hint = a.hint
      await tx.objectStore('levels').put({ userId, gameId, gameMode, ...a.state })
      await tx.objectStore('results').add(result)
    }
    await tx.objectStore('sessions').put({ ...session, run: { ...session.run, offer: hint }, updatedAt: Date.now() })
    return hint
  })
}

/** 오늘의 게임 한 판을 마쳤을 때 부른다. 자유 게임과 연습은 보상이 없다. */
export async function completeSession(db: DB, session: Session): Promise<Reward[]> {
  const tx = open(db), { userId, day, gameId } = session
  return whole(tx, async () => {
    await tx.objectStore('sessions').put({ ...session, done: true, updatedAt: Date.now() })
    const plan = await tx.objectStore('dailyPlan').get([userId, day])
    if (session.mode !== 'day' || !plan?.games.includes(gameId)) return []

    const { give, arrive, given, rewards } = await giver(tx, userId)
    await give('game', day, gameId, 1)
    const all = await rewards.index('byUserType').getAll([userId, 'game'])
    const today = all.filter(r => r.period === day).map(r => r.target)
    if (plan.games.every(g => today.includes(g))) await give('allFive', day, 'bonus', 4)

    const mon = weekStart(day), next = addDays(mon, 7)
    const week = all.filter(r => r.period >= mon && r.period < next)
    const days = new Set(week.map(r => r.period)).size
    if (days >= 3) await give('weekDays', mon, 'days3', 0, '도장')
    if (days >= 5) await give('weekDays', mon, 'days5', 10)
    if (days >= 7) await give('weekDays', mon, 'days7', 0, '특별 엽서')
    if (new Set(week.map(r => r.target)).size >= 7) await give('weekVariety', mon, 'games7', 0, '카드 테마')
    await arrive()
    return given
  })
}
