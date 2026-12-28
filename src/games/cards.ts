import { pick, type Rng } from '../engine/random'
import { ITEM_IDS, type ItemId } from './items'
/** 상품이 모자라는 단계는 서로 구별되는 기호로 채운다 */
export const SYMBOLS = { circle: '원', triangle: '세모', square: '네모', star: '별' } as const
export type SymbolId = keyof typeof SYMBOLS
export type Face = ItemId | SymbolId
export const CARD_LEVELS = [3, 4, 6, 8, 10]
export interface CardProblem { deck: Face[]; pairs: number; previewMs: number }
export function makeCards(level: number, r: Rng): CardProblem {
  const pairs = CARD_LEVELS[level - 1]!
  const faces: Face[] = [...pick<Face>(ITEM_IDS, pairs, r), ...pick(Object.keys(SYMBOLS) as SymbolId[], Math.max(0, pairs - ITEM_IDS.length), r)]
  return { deck: pick([...faces, ...faces], pairs * 2, r), pairs, previewMs: 3000 }
}
/** 두 장을 뒤집는 것이 한 번. 짝 수의 3배 이내면 첫 시도 정답으로 본다. */
export const isGoodCards = (p: CardProblem, turns: number) => turns <= p.pairs * 3
