import type { ComponentType, ReactNode } from 'react'
import type { GameId, Phase, Settings } from '../types'
import type { Rng } from '../engine/random'
import type { PATHS } from '../services/assets'
import { shopMaxLevel } from './shopping'
import { gameOf } from './catalog'
import { pathGame } from './views/PathView'
import { shopGame } from './views/ShopView'
import { changeGame } from './views/ChangeView'
import { cardGame } from './views/CardView'
import { flagGame } from './views/FlagView'
import { glanceGame } from './views/GlanceView'
import { sequenceGame } from './views/SequenceView'
import { proverbGame } from './views/ProverbView'
import { initialGame } from './views/InitialView'
import { groupGame } from './views/GroupView'
import { waterGame } from './views/WaterView'
import { mahjongGame } from './views/MahjongView'
import { trioGame } from './views/TrioView'
import { soloGame } from './views/SoloView'

export interface ViewProps<P, S> {
  problem: P
  state: S
  phase: Phase
  /** 이미 힌트를 본 뒤의 다시 풀기인지 */
  retrying: boolean
  paused: boolean
  noTimeLimit: boolean
  set(next: S): void
  /** 구령. ‘청기백기 구령 소리’ 설정을 따른다. */
  call(text: string): void
  /** 채점 결과를 알린다. finished면 틀려도 다시 풀지 않고 끝낸다(카드). */
  submit(ok: boolean, state: S, finished?: boolean): void
  /** 도움을 받았다. 첫 시도 정답으로 세지 않는다. */
  useHelp(next: S): void
  /** 화면 폭이 바뀌어 문제를 새로 만들어야 할 때 */
  remake(): void
  say(text: string): void
  /** 판이 있는 게임은 머리글도 직접 그리므로 일시정지를 넘겨받는다 */
  pause?(): void
}
export interface GameDef<P = any, S = any> {
  /** 모드가 둘인 게임만 적는다. 모드마다 난이도를 따로 기억하고, 보상은 게임당 하루 한 번이다. */
  modes?: Record<string, string>
  how: string | ((mode: string) => string)
  make(level: number, r: Rng, mode: string): P
  /** 판을 골라 하는 게임의 배치와 난이도 묶음. 화면을 꽉 채우고, 끝난 뒤의 안내도 View가 맡는다. */
  board?: { bg: Parameters<typeof PATHS.board>[0]; names: string[]; /** 판의 크기를 알리는 말 */ note(n: number): string; Thumb: ComponentType<{ n: number }>; tiers: [name: string, from: number, to: number][] }
  /** 정해 둔 문제 가운데서 내는 게임은 문제의 이름을 돌려준다. 최근에 낸 문제를 피하는 데 쓴다. */
  key?(p: P): string
  start(p: P): S
  /** 힌트를 본 뒤 다시 풀 때의 상태 */
  retry(p: P): S
  hint(p: P): string
  solution(p: P): ReactNode
  View: ComponentType<ViewProps<P, S>>
}
const DEFS: Partial<Record<GameId, GameDef>> = { G01: pathGame, G02: shopGame, G03: changeGame, G04: cardGame, G05: flagGame, G06: glanceGame, G07: sequenceGame, G08: proverbGame, G09: initialGame, G13: groupGame, G10: waterGame, G11: mahjongGame, G14: trioGame, G12: soloGame }
export const PLAYABLE = Object.keys(DEFS) as GameId[]
export const defOf = (id: GameId): GameDef => DEFS[id]!
export const modesOf = (id: GameId) => Object.keys(defOf(id).modes ?? { base: '' })
/** 자유 게임과 기록에 쓰는 이름. 모드가 있으면 모드 이름을 쓴다. */
export const nameOf = (id: GameId, mode = 'base') => defOf(id)?.modes?.[mode] ?? gameOf(id).name
export const howOf = (id: GameId, mode: string) => { const h = defOf(id).how; return typeof h === 'string' ? h : h(mode) }
export const maxLevelOf = (id: GameId) => (id === 'G02' ? shopMaxLevel() : gameOf(id).maxLevel)
/** 다 푼 판의 번호를 담는 설정 항목 */
const WON = { G10: 'water', G11: 'mahjong', G12: 'cards', G14: 'trio' } as const
export const wonKey = (id: GameId) => WON[id as keyof typeof WON]
export const wonOf = (s: Settings, id: GameId) => s[wonKey(id)]
