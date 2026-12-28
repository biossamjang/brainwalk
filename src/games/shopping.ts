import { pick, type Rng } from '../engine/random'
import { ITEM_IDS, type ItemId } from './items'
/** [기억할 상품, 전체 상품] */
export const SHOP_LEVELS: [number, number][] = [[2, 6], [3, 9], [4, 12], [5, 16], [6, 20]]
/** 준비된 상품 수로 열 수 있는 가장 높은 단계 */
export const shopMaxLevel = (items = ITEM_IDS.length) => Math.max(1, SHOP_LEVELS.filter(l => l[1] <= items).length)
export interface ShopProblem { targets: ItemId[]; shelf: ItemId[]; ms: number }
export function makeShop(level: number, r: Rng): ShopProblem {
  const [need, total] = SHOP_LEVELS[Math.min(level, shopMaxLevel()) - 1]!
  const shelf = pick(ITEM_IDS, total, r)
  return { shelf, targets: pick(shelf, need, r), ms: need * 3000 + 3000 }
}
export const isRightShop = (p: ShopProblem, chosen: ItemId[]) => chosen.length === p.targets.length && p.targets.every(t => chosen.includes(t))
