import { int, type Rng } from '../engine/random'

/** 기본 모드: 불이 켜진 칸을 켜진 순서대로 누른다. */
export interface OrderProblem { mode: 'base'; pads: number; order: number[] }
/** [칸 수, 순서 길이] */
export const ORDER_LEVELS: [number, number][] = [[4, 2], [4, 3], [6, 4], [9, 5], [9, 6]]
export function makeOrder(level: number, r: Rng): OrderProblem {
  const [pads, len] = ORDER_LEVELS[level - 1]!, order: number[] = []
  // 같은 칸이 바로 이어지면 두 번 켜진 것을 알아보기 어려워 피한다
  while (order.length < len) { const p = int(pads, r); if (p !== order.at(-1)) order.push(p) }
  return { mode: 'base', pads, order }
}

/** 숫자 모드: 잠깐 보인 숫자를 그대로 또는 거꾸로 누른다. */
export interface NumberProblem { mode: 'number'; digits: number[]; reverse: boolean; ms: number }
/** [자릿수, 거꾸로] */
export const NUMBER_LEVELS: [number, boolean][] = [[3, false], [4, false], [5, false], [3, true], [4, true]]
export function makeNumber(level: number, r: Rng): NumberProblem {
  const [len, reverse] = NUMBER_LEVELS[level - 1]!, digits: number[] = []
  while (digits.length < len) { const d = int(10, r); if (d !== digits.at(-1)) digits.push(d) }
  // 앞뒤가 같은 숫자는 거꾸로 눌러도 같아서 다시 만든다
  if (reverse && digits.join() === [...digits].reverse().join()) return makeNumber(level, r)
  return { mode: 'number', digits, reverse, ms: len * 1200 + 1500 }
}
export const numberAnswer = (p: NumberProblem) => (p.reverse ? [...p.digits].reverse() : p.digits)
