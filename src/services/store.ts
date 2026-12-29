import { create } from 'zustand'
import type { GameId, PlayMode, Reward, Session, Settings } from '../types'
import { defOf, wonKey, wonOf } from '../games/registry'
import * as P from './player'
import { hush, speak } from './speech'

export type Page = 'home' | 'free' | 'map' | 'stats' | 'me' | 'play' | 'result' | 'stages'
interface App extends Partial<P.Snapshot> {
  page: Page
  fatal?: string
  session?: Session
  /** 게임 설명 화면을 보여 주는 중인지 */
  intro: boolean
  outcome?: { session: Session; rewards: Reward[]; km: number }
  /** 저장에 실패하면 다시 할 일을 담아 둔다. 성공하기 전에는 다음 화면으로 가지 않는다. */
  retry?: () => void
  busy: boolean
  /** 자유 게임에서 고른 단계. 앱을 닫을 때까지 기억한다. */
  freeLevels: Record<string, number>
  updateApp?: () => void
  load(): Promise<void>
  /** 자유 게임 화면에서 고른 종류 */
  kind: number
  /** 판 고르기 화면을 보여 줄 게임 */
  boardGame: GameId
  go(p: Page, game?: GameId): void
  walk(): Promise<void>
  play(mode: PlayMode, gameId: GameId, level?: number, gameMode?: string): Promise<void>
  begin(): void
  setView(view: unknown): void
  submit(ok: boolean, view: unknown, finished?: boolean): void
  help(view: unknown): void
  again(): void
  giveUp(): void
  remake(): void
  next(accept?: boolean): void
  leave(): Promise<void>
  change(s: Partial<Settings>): void
  /** 일요일에 게임 두 가지를 고른다 */
  pick(two: GameId[]): void
}
let startedAt = 0
export const useApp = create<App>((set, get) => {
  /** 저장이 끝난 뒤에만 화면을 바꾼다. 실패하면 안내와 다시 시도 버튼이 나온다. */
  const safely = async (work: () => Promise<Partial<App> | void>) => {
    if (get().busy) return
    set({ busy: true })
    try { const next = await work(); set({ ...next, retry: undefined, busy: false }) }
    catch (e) { console.error(e); set({ busy: false, retry: () => void safely(work) }) }
  }
  const run = (r: Partial<Session['run']>): Session => { const s = get().session!; return { ...s, run: { ...s.run, ...r } } }
  /** 조작 도중의 저장. 실패해도 계속할 수 있게 하되 안내한다. */
  const keep = (session: Session) => { set({ session }); P.saveSession(session).then(() => { if (get().retry && !get().busy) set({ retry: undefined }) }, () => set({ retry: () => keep(get().session ?? session) })) }
  return {
    page: 'home', intro: false, busy: false, freeLevels: {}, boardGame: 'G11', kind: 0,
    load: async () => { try { set({ ...(await P.loadSnapshot()), fatal: undefined }) } catch (e) { console.error(e); set({ fatal: '이 브라우저에서는 기록을 저장할 수 없어요. 시크릿 창이라면 일반 창에서 열어 주세요.' }) } },
    go: (page, game) => { hush(); set({ ...(game && { boardGame: game }), page, session: undefined, outcome: undefined }); scrollTo(0, 0); void get().load() },
    walk: async () => {
      await get().load()
      const { settings, resume, games = [], done = [] } = get()
      if (!settings) return
      if (!settings.practiced) return get().play('practice', 'G01')
      const next = games.find(g => !done.includes(g))
      if (resume) { startedAt = Date.now(); set({ session: resume, page: 'play', intro: false }); return scrollTo(0, 0) }
      if (next) await get().play('day', next)
      else get().go('home')
    },
    play: async (mode, gameId, level, gameMode) => safely(async () => { const session = await P.newSession(get().settings!.userId, mode, gameId, level, gameMode); await P.saveSession(session); scrollTo(0, 0); return { session, page: 'play', intro: !defOf(gameId).board, outcome: undefined, ...(defOf(gameId).board && { freeLevels: { ...get().freeLevels, [gameId]: session.run.level } }) } }),
    begin: () => { startedAt = Date.now(); set({ intro: false }) },
    setView: view => keep(run({ view })),
    submit: (ok, view, finished = false) => void safely(async () => {
      const s = get().session!, first = s.run.tries === 0
      const phase = ok || finished ? 'solved' : first ? 'hint' : 'solution'
      let session = run({ view, phase, tries: s.run.tries + 1 })
      if (ok && defOf(s.gameId).board) {
        const old = get().settings!, settings = { ...old, [wonKey(s.gameId)]: [...new Set([...wonOf(old, s.gameId), s.run.level])] }
        session = { ...session, done: true }; await P.saveSettings(settings); await P.saveSession(session)
        return { session, settings, kept: (get().kept ?? []).filter(k => k.gameId !== s.gameId) }
      }
      if (first) session = await P.recordFirstTry(session, ok, false, Date.now() - startedAt, get().settings!.fixLevel)
      else await P.saveSession(session)
      const line = phase === 'solved' ? '잘하셨어요!' : phase === 'hint' ? defOf(s.gameId).hint(s.run.problem) : '풀이를 함께 확인해요.'
      speak(line, get().settings!.sound)
      return { session }
    }),
    help: view => void safely(async () => {
      const s = get().session!
      let session = run({ view, tries: Math.max(1, s.run.tries) })
      if (s.run.tries === 0) session = await P.recordFirstTry(session, false, true, Date.now() - startedAt, get().settings!.fixLevel)
      else await P.saveSession(session)
      return { session }
    }),
    again: () => { const s = get().session!; keep(run({ phase: 'play', view: defOf(s.gameId).retry(s.run.problem) })) },
    giveUp: () => keep(run({ phase: 'solution' })),
    remake: () => { const s = get().session!, r = P.newRun(s.gameId, s.run.level, s.gameMode); keep(run({ problem: r.problem, view: r.view })) },
    next: accept => void safely(async () => {
      const s = get().session!
      if (s.run.phase === 'play' || s.run.phase === 'hint') return
      if (accept !== undefined) await P.replyOffer(s, accept)
      if (s.question + 1 < s.total) {
        const level = s.mode === 'day' ? await P.levelOf(s.userId, s.gameId, s.gameMode) : s.run.level
        const session: Session = { ...s, question: s.question + 1, run: P.newRun(s.gameId, level, s.gameMode) }
        await P.saveSession(session); startedAt = Date.now(); scrollTo(0, 0)
        return { session }
      }
      if (s.mode === 'practice') {
        const settings = { ...get().settings!, practiced: true }
        await P.saveSettings(settings)
        setTimeout(() => void get().walk())
        return { settings }
      }
      const rewards = await P.finishSession(s), snap = await P.loadSnapshot()
      hush(); scrollTo(0, 0)
      return { ...snap, resume: snap.resume, session: undefined, page: 'result', outcome: { session: s, rewards, km: snap.km } }
    }),
    leave: async () => { const s = get().session; if (s?.mode === 'free' && defOf(s.gameId).board) get().go('stages', s.gameId); else get().go(s?.mode === 'free' ? 'free' : 'home') },
    pick: two => void safely(() => P.pickSunday(get().settings!, two)),
    change: patch => void safely(async () => { const settings = { ...get().settings!, ...patch }; await P.saveSettings(settings); return { settings } }),
  }
})
