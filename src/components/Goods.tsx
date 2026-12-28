import { ITEMS, type ItemId } from '../games/items'
import { SYMBOLS, type Face, type SymbolId } from '../games/cards'
import { PATHS } from '../services/assets'
import { Picture } from './ui'
const SHAPES: Record<SymbolId, string> = { circle: 'M50 14a36 36 0 1 0 .1 0z', triangle: 'M50 12L90 84H10z', square: 'M18 18h64v64H18z', star: 'M50 8l12 28 30 3-23 20 7 30-26-16-26 16 7-30L8 39l30-3z' }
export const faceName = (f: Face) => (f in ITEMS ? ITEMS[f as ItemId] : SYMBOLS[f as SymbolId])
/** 상품과 기호. 이름을 늘 함께 보여 그림이 없어도 구별된다. */
export function Goods({ face }: { face: Face }) {
  return <span className="goods">
    {face in ITEMS ? <Picture path={PATHS.item(face as ItemId)} /> : <svg viewBox="0 0 100 100" aria-hidden="true"><path d={SHAPES[face as SymbolId]} /></svg>}
    <span>{faceName(face)}</span>
  </span>
}
