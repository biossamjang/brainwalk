import 'fake-indexeddb/auto'
import { expect, it } from 'vitest'
import { addDays } from '../src/engine/clock'
import { answerOffer } from '../src/engine/difficulty'
import { maxLevelOf } from '../src/games/registry'
import { DAILY_MIN, DAILY_V01 } from '../src/games/catalog'
import { openBrainwalk } from '../src/storage/db'
import { exportBackup, parseBackup, restoreBackup } from '../src/storage/backup'
import { completeSession, getOrCreatePlan, repickPlan, saveAnswer, visit } from '../src/storage/progress'
import type { GameId, Session } from '../src/types'

let n = 0
const fresh = () => openBrainwalk('t' + n++)
const s = (day: string, gameId: GameId, mode: Session['mode'] = 'day'): Session =>
  ({ id: crypto.randomUUID(), userId: 'u', mode, gameId, gameMode: 'base', day, question: 3, total: 3, run: { level: 1, problem: null, view: null, phase: 'solved', tries: 0, offer: 'none' }, done: false, updatedAt: 0 })
const km = async (db: Awaited<ReturnType<typeof fresh>>) => (await db.get('travel', 'u'))?.km ?? 0

it('첫날 10km로 수원에 도착한다', async () => {
  const db = await fresh(), d = '2027-01-04'
  await getOrCreatePlan(db, 'u', d, () => DAILY_V01); await visit(db, 'u', d); await visit(db, 'u', d)
  let last; for (const g of DAILY_V01) last = await completeSession(db, s(d, g))
  expect(await km(db)).toBe(10)
  expect(last!.map(r => r.type)).toEqual(['game', 'allFive', 'city'])
})
it('다시 하기, 동시 완료, 자유 게임으로 거리가 늘지 않는다', async () => {
  const db = await fresh(), d = '2027-01-04'
  await getOrCreatePlan(db, 'u', d, () => DAILY_V01)
  await Promise.all([1, 2, 3, 4].map(() => completeSession(db, s(d, 'G01'))))
  await completeSession(db, s(d, 'G01')); await completeSession(db, s(d, 'G02', 'free')); await completeSession(db, s(d, 'G07'))
  expect(await km(db)).toBe(1)
})
it('주 5일째 60km, 6일째 70km로 대전에 도착한다', async () => {
  const db = await fresh(), got: number[] = []
  for (let i = 0; i < 7; i++) {
    const d = addDays('2027-01-04', i)
    await getOrCreatePlan(db, 'u', d, () => DAILY_V01); await visit(db, 'u', d)
    for (const g of DAILY_V01) await completeSession(db, s(d, g))
    got.push(await km(db))
  }
  expect(got).toEqual([10, 20, 30, 40, 60, 70, 80])
  const w = (await db.getAll('rewards')).filter(r => r.type === 'weekDays').map(r => r.target)
  expect(w.sort()).toEqual(['days3', 'days5', 'days7'])
  expect(await db.get('rewards', ['u', 'city', 'round1', 'city_04'])).toBeTruthy()
})
it('주간 7종 미션', async () => {
  const db = await fresh()
  await getOrCreatePlan(db, 'u', '2027-01-04', () => DAILY_MIN.slice(0, 5)); await getOrCreatePlan(db, 'u', '2027-01-05', () => DAILY_MIN.slice(2))
  for (const g of DAILY_MIN.slice(0, 5)) await completeSession(db, s('2027-01-04', g))
  for (const g of DAILY_MIN.slice(5)) await completeSession(db, s('2027-01-05', g))
  expect((await db.getAll('rewards')).filter(r => r.type === 'weekVariety').length).toBe(1)
})
it('하루 계획은 동시에 만들어도 하나다', async () => {
  const db = await fresh()
  const p = await Promise.all([getOrCreatePlan(db, 'u', 'd', () => ['G01']), getOrCreatePlan(db, 'u', 'd', () => ['G02'])])
  expect(p[0].games).toEqual(p[1].games)
})
it('저장이 실패하면 판, 보상, 거리가 모두 되돌아간다', async () => {
  const db = await fresh(), d = '2027-01-04'
  await getOrCreatePlan(db, 'u', d, () => DAILY_V01)
  const add = IDBObjectStore.prototype.put
  IDBObjectStore.prototype.put = function (v, k) { if (this.name === 'travel') throw new Error('저장 공간 부족'); return add.call(this, v, k!) }
  await expect(completeSession(db, s(d, 'G01'))).rejects.toThrow(); IDBObjectStore.prototype.put = add
  expect(await db.count('rewards')).toBe(0); expect(await db.count('sessions')).toBe(0); expect(await km(db)).toBe(0)
})
const answer = (x: Session, question: number, ok: boolean) => ({ sessionId: x.id, question, userId: 'u', day: x.day, gameId: x.gameId, gameMode: 'base', mode: x.mode, level: 1, firstTryCorrect: ok, hintUsed: !ok, ms: 1 })
it('같은 문제를 두 번 저장해도 난이도에는 한 번만 반영한다', async () => {
  const db = await fresh(), x = s('2027-01-04', 'G01')
  await Promise.all([saveAnswer(db, x, answer(x, 0, false), 10, false), saveAnswer(db, x, answer(x, 0, false), 10, false)])
  expect((await db.get('levels', ['u', 'G01', 'base']))!.wrongStreak).toBe(1)
})
it('가장 높은 단계에서는 승급을 묻지 않는다', async () => {
  const db = await fresh(), x = s('2027-01-04', 'G02'), h = []
  for (let q = 0; q < 5; q++) h.push(await saveAnswer(db, x, answer(x, q, true), 1, false))
  expect(h).toEqual(Array(5).fill('none'))
})
it('백업을 새 기기에 복원하면 같고, 두 번 불러와도 거리가 늘지 않는다', async () => {
  const a = await fresh(), d = '2027-01-04'
  await a.put('settings', { userId: 'u', bigText: true, sound: false, music: true, call: true, effects: true, buzz: true, tiles: 'classic', mahjong: [], trio: [], water: [], cards: [], noTimeLimit: false, fixLevel: false, favorites: [], practiced: true })
  await getOrCreatePlan(a, 'u', d, () => DAILY_V01); await visit(a, 'u', d)
  for (const g of DAILY_V01) await completeSession(a, s(d, g))
  const file = JSON.stringify(await exportBackup(a, 'u')), b = await fresh()
  await visit(b, 'other', d)
  await restoreBackup(b, parseBackup(file)); await restoreBackup(b, parseBackup(file))
  expect((await exportBackup(b, 'u')).data).toEqual((await exportBackup(a, 'u')).data)
  expect(await completeSession(b, s(d, 'G01'))).toEqual([])
})
it('잘못된 백업은 거절한다', async () => {
  const db = await fresh()
  await db.put('settings', { userId: 'u', bigText: false, sound: false, music: true, call: true, effects: true, buzz: true, tiles: 'classic', mahjong: [], trio: [], water: [], cards: [], noTimeLimit: false, fixLevel: false, favorites: [], practiced: true })
  await visit(db, 'u', '2027-01-04')
  const good = await exportBackup(db, 'u'), bad = (f: (b: any) => void) => { const c = structuredClone(good); f(c); return () => parseBackup(JSON.stringify(c)) }
  expect(() => parseBackup('{')).toThrow(); expect(bad(b => { b.version = 99 })).toThrow('새로운 버전'); expect(bad(b => { b.data.travel[0].km = 999 })).toThrow('거리')
  expect(bad(b => { delete b.data.results })).toThrow(); expect(bad(b => { b.data.rewards[0].userId = 'x' })).toThrow(); expect(bad(() => {})).not.toThrow()
})
it('상품 12종 때 3단계가 끝이던 이용자는 기록을 그대로 두고 4단계로 올라갈 수 있다', async () => {
  const db = await fresh(), x = s('2027-01-04', 'G02'), h = []
  await db.put('levels', { userId: 'u', gameId: 'G02', gameMode: 'base', level: 3, recent: [], wrongStreak: 0 })
  for (let q = 0; q < 5; q++) expect(await saveAnswer(db, x, answer(x, q, true), 3, false)).toBe('none') // 예전 앱: 3단계가 끝
  const y = s('2027-01-05', 'G02')
  for (let q = 0; q < 5; q++) h.push(await saveAnswer(db, y, answer(y, q, true), maxLevelOf('G02'), false))
  expect(h).toEqual(['none', 'none', 'none', 'none', 'offerUp'])
  expect(answerOffer((await db.get('levels', ['u', 'G02', 'base']))!, true, maxLevelOf('G02')).level).toBe(4)
})
it('대전에서 멈춰 있던 거리의 보상은 다음 접속 때 한 번만 지급된다', async () => {
  const db = await fresh(), stops = async () => (await db.getAll('rewards')).filter(r => r.type === 'city' || r.type === 'rest').map(r => r.target).sort()
  // 예전 앱: 130km를 걸었지만 대전(70km)까지만 받음
  await db.put('travel', { userId: 'u', round: 1, km: 130 })
  await db.put('rewards', { userId: 'u', type: 'game', period: '2027-01-04', target: 'G01', km: 130, item: '', at: 1 })
  for (const [type, target] of [['city', 'city_02'], ['city', 'city_03'], ['rest', 'rest60'], ['city', 'city_04']] as const) await db.put('rewards', { userId: 'u', type, period: 'round1', target, km: 0, item: '', at: 1 })
  const got = await visit(db, 'u', '2027-01-20')
  expect(got.map(r => r.target)).toEqual(['app', 'rest100', 'city_05'])
  expect(await visit(db, 'u', '2027-01-20')).toEqual([]); expect((await stops()).length).toBe(6)
  expect(await km(db)).toBe(131); expect(() => parseBackup('{}')).toThrow()
})
it('1,200km를 채우면 서울 완주 보상을 한 번 받고, 거리는 계속 쌓인다', async () => {
  const db = await fresh()
  await db.put('travel', { userId: 'u', round: 1, km: 1199 })
  expect((await visit(db, 'u', '2027-05-01')).at(-1)).toMatchObject({ type: 'city', target: 'city_01', item: '완주앨범' })
  expect((await visit(db, 'u', '2027-05-02')).map(r => r.type)).toEqual(['visit']); expect(await km(db)).toBe(1201)
})
it('일요일 게임은 시작하기 전까지만 바꿀 수 있고, 백업에도 남는다', async () => {
  const db = await fresh(), day = '2027-01-03', first = await getOrCreatePlan(db, 'u', day, () => DAILY_V01), mine: GameId[] = ['G07', 'G06', 'G01', 'G02', 'G03']
  expect(first.picked).toBeUndefined()
  expect(await repickPlan(db, 'u', day, ['G07', 'G06'], mine)).toEqual({ userId: 'u', day, games: mine, picked: ['G07', 'G06'] })
  await db.put('sessions', s('2027-01-02', 'G01')); expect((await repickPlan(db, 'u', day, ['G01', 'G02'], DAILY_V01))!.picked).toEqual(['G01', 'G02']) // 어제 판은 상관없다
  await db.put('sessions', s(day, 'G01')); expect((await repickPlan(db, 'u', day, ['G07', 'G06'], mine))!.games).toEqual(DAILY_V01)
})
