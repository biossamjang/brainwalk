import type { ComponentType, ReactNode } from 'react'
import type { GameId, Phase } from '../types'
import type { Rng } from '../engine/random'
import { shopMaxLevel } from './shopping'
import { gameOf } from './catalog'
import { pathGame } from './views/PathView'
import { shopGame } from './views/ShopView'
import { changeGame } from './views/ChangeView'
import { cardGame } from './views/CardView'
import { flagGame } from './views/FlagView'

export interface ViewProps<P, S> {
  problem: P
  state: S
  phase: Phase
  /** 이미 힌트를 본 뒤의 다시 풀기인지 */
  retrying: boolean
  paused: boolean
  noTimeLimit: boolean
  set(next: S): void
  /** 채점 결과를 알린다. finished면 틀려도 다시 풀지 않고 끝낸다(카드). */
  submit(ok: boolean, state: S, finished?: boolean): void
  /** 도움을 받았다. 첫 시도 정답으로 세지 않는다. */
  useHelp(next: S): void
  /** 화면 폭이 바뀌어 문제를 새로 만들어야 할 때 */
  remake(): void
  say(text: string): void
}
export interface GameDef<P = any, S = any> {
  how: string
  make(level: number, r: Rng): P
  start(p: P): S
  /** 힌트를 본 뒤 다시 풀 때의 상태 */
  retry(p: P): S
  hint(p: P): string
  solution(p: P): ReactNode
  View: ComponentType<ViewProps<P, S>>
}
const DEFS: Partial<Record<GameId, GameDef>> = { G01: pathGame, G02: shopGame, G03: changeGame, G04: cardGame, G05: flagGame }
export const PLAYABLE = Object.keys(DEFS) as GameId[]
export const defOf = (id: GameId): GameDef => DEFS[id]!
export const maxLevelOf = (id: GameId) => (id === 'G02' ? shopMaxLevel() : gameOf(id).maxLevel)
