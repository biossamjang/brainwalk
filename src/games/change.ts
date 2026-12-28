import { pick, type Rng } from '../engine/random'
import type { ItemId } from './items'
export interface Good { item: ItemId; label: string; price: number }
const g = (item: ItemId, label: string, price: number): Good => ({ item, label, price })
const CHEAP = [g('onion', '양파 한 개', 600), g('potato', '감자 한 개', 500), g('apple', '사과 한 개', 900), g('tofu', '작은 두부', 800)]
const FOOD = [g('apple', '사과', 3000), g('milk', '우유', 2500), g('tofu', '두부', 1200), g('onion', '양파', 2700), g('potato', '감자', 1900), g('pear', '배', 3500)]
const BULK = [g('pear', '배 한 상자', 24500), g('apple', '사과 한 봉지', 9800), g('potato', '감자 한 상자', 12500), g('milk', '우유 한 묶음', 7800), g('onion', '양파 한 망', 6400)]
export const CHANGE_LEVELS: { goods: Good[]; count: number; paid: number }[] = [
  { goods: CHEAP, count: 1, paid: 1000 }, { goods: FOOD, count: 1, paid: 5000 }, { goods: FOOD, count: 2, paid: 10000 },
  { goods: FOOD, count: 3, paid: 10000 }, { goods: BULK, count: 3, paid: 50000 }]
export const CASH = [10000, 5000, 1000, 500, 100]
export interface ChangeProblem { goods: Good[]; sum: number; paid: number; answer: number }
export function makeChange(level: number, r: Rng): ChangeProblem {
  const L = CHANGE_LEVELS[level - 1]!
  for (;;) {
    const goods = pick(L.goods, L.count, r), sum = goods.reduce((a, g) => a + g.price, 0)
    if (sum < L.paid) return { goods, sum, paid: L.paid, answer: L.paid - sum }
  }
}
/** 어떤 지폐와 동전을 쓰든 합계가 같으면 정답이다. */
export const isRightChange = (p: ChangeProblem, chosen: number[]) => chosen.reduce((a, b) => a + b, 0) === p.answer
