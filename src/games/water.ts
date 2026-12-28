import { pick, type Rng } from '../engine/random'
/** 병 하나에 네 칸. 배열의 앞이 바닥, 뒤가 맨 위다. 값은 색 번호. */
export const DEPTH = 4
/** [색의 수, 빈 병의 수] */
export const WATER_LEVELS: [number, number][] = [[2, 2], [3, 2], [4, 2], [5, 2], [6, 2], [7, 2], [8, 2]]
export type Bottles = number[][]
export type Move = [from: number, to: number]
export interface WaterProblem { bottles: Bottles }

export const full = (b: number[]) => b.length === DEPTH && b.every(c => c === b[0])
export const solved = (s: Bottles) => s.every(b => !b.length || full(b))
/** 한 번에 옮겨지는 칸 수. 맨 위의 이어진 같은 색이 들어갈 자리만큼 옮겨진다. 옮길 수 없으면 0. */
export function amount(s: Bottles, [from, to]: Move): number {
  const a = s[from]!, b = s[to]!, top = a.at(-1)
  if (from === to || top === undefined || full(a) || b.length === DEPTH || (b.length && b.at(-1) !== top)) return 0
  let run = 0
  while (run < a.length && a[a.length - 1 - run] === top) run++
  return Math.min(run, DEPTH - b.length)
}
export function pour(s: Bottles, m: Move): Bottles {
  const n = amount(s, m), c = s[m[0]]!.at(-1)!
  return s.map((b, i) => (i === m[0] ? b.slice(0, b.length - n) : i === m[1] ? [...b, ...Array<number>(n).fill(c)] : b))
}
/** 쓸모 있는 수만 고른다. 한 색뿐인 병을 빈 병에 옮기는 것은 제자리걸음이라 뺀다. */
export function moves(s: Bottles): Move[] {
  const out: Move[] = [], empty = s.findIndex(b => !b.length)
  s.forEach((a, i) => s.forEach((b, j) => {
    if (!amount(s, [i, j])) return
    if (!b.length && (j !== empty || a.every(c => c === a[0]))) return
    out.push([i, j])
  }))
  return out
}
/** 남은 일의 양: 색이 바뀌는 경계와, 같은 색이 흩어진 바닥의 수 */
const cost = (s: Bottles) => { let n = 0; const floor = new Set<number>(); for (const b of s) { b.forEach((c, i) => { if (i && b[i - 1] !== c) n++ }); if (b.length) { if (floor.has(b[0]!)) n++; floor.add(b[0]!) } } return n }
/** 병의 순서만 다른 상태는 같은 것으로 본다 */
const keyOf = (s: Bottles) => s.map(b => b.join('')).sort().join('|')
/**
 * 풀이를 찾는다. 남은 일이 적은 상태부터 살핀다. 풀 수 없으면 null.
 * 끝까지 찾아도 정해지지 않으면(limit) undefined.
 */
export function solve(start: Bottles, limit = 30000): Move[] | null | undefined {
  interface Node { s: Bottles; prev?: Node; m?: Move; deep: number }
  const lanes: Node[][] = [], seen = new Set([keyOf(start)])
  const push = (n: Node) => { const c = cost(n.s) * 3 + n.deep; (lanes[c] ??= []).push(n) }
  push({ s: start, deep: 0 })
  for (let count = 0; count < limit; count++) {
    const lane = lanes.find(l => l?.length), n = lane?.pop()
    if (!n) return null
    if (solved(n.s)) { const out: Move[] = []; for (let x: Node | undefined = n; x?.m; x = x.prev) out.unshift(x.m); return out }
    for (const m of moves(n.s)) { const s = pour(n.s, m), k = keyOf(s); if (!seen.has(k)) { seen.add(k); push({ s, prev: n, m, deep: n.deep + 1 }) } }
  }
  return undefined
}
export function makeWater(level: number, r: Rng): WaterProblem {
  const [colors, empty] = WATER_LEVELS[level - 1]!
  for (;;) {
    // 여덟 가지 색에서 골라, 낮은 단계에서도 매번 다른 색이 나온다
    const use = pick([0, 1, 2, 3, 4, 5, 6, 7], colors, r), all = use.flatMap(c => Array<number>(DEPTH).fill(c)), mixed = pick(all, all.length, r)
    const bottles: Bottles = [...use.map((_, i) => mixed.slice(i * DEPTH, (i + 1) * DEPTH)), ...Array.from({ length: empty }, () => [])]
    // 처음부터 거의 다 모인 병이 있으면 싱거우니 다시 섞는다
    if (bottles.some(b => b.length && new Set(b).size === 1)) continue
    if (solve(bottles)) return { bottles }
  }
}
