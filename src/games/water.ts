import { pick, type Rng } from '../engine/random'
/** 병 하나에 네 칸. 배열의 앞이 바닥, 뒤가 맨 위다. 값은 색 번호. */
export const DEPTH = 4
export interface WaterStage { name: string; colors: number; empty: number; /** 맨 위 아래의 색을 물음표로 가리는 판 */ veiled: boolean }
/** 판의 순서는 난이도다. `이름, 색의 수, 빈 병의 수, 가림` */
export const WATERS: WaterStage[] = ([
  ['이슬방울', 2, 2], ['옹달샘', 3, 2], ['우물', 3, 2], ['실개천', 4, 2], ['빗방울', 4, 2], ['안개', 4, 2, true], ['시냇물', 5, 2], ['빨래터', 5, 2], ['연못', 6, 2],
  ['물레방아', 6, 2], ['새벽안개', 5, 2, true], ['여울', 6, 2], ['나루터', 7, 2], ['가랑비', 6, 2, true], ['저수지', 7, 2], ['폭포', 4, 1], ['무지개', 8, 2], ['물안개', 7, 2, true], ['호수', 8, 2], ['소나기', 9, 2],
  ['장마', 8, 2, true], ['강줄기', 9, 2], ['급류', 5, 1], ['뱃길', 10, 2], ['바다 안개', 9, 2, true], ['포구', 10, 2], ['등대', 11, 2], ['밀물', 10, 2, true], ['먼바다', 12, 2], ['깊은 바다', 12, 2, true],
] as [string, number, number, boolean?][]).map(([name, colors, empty, veiled = false]) => ({ name, colors, empty, veiled }))
export const WATER_STAGES = WATERS.length, INK_COUNT = 12
export type Bottles = number[][]
export type Move = [from: number, to: number]
export interface WaterProblem { stage: number; bottles: Bottles }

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
/** 맨 위에 이어진 같은 색의 칸 수 */
export const topRun = (b: number[]) => { let n = 0; while (n < b.length && b[b.length - 1 - n] === b.at(-1)) n++; return n }
/** 병마다 바닥에서부터 가려진 칸 수. 한 번 드러난 색은 되돌려도 다시 가리지 않으므로 앞의 값(old)보다 늘지 않는다. */
export const veilOf = (s: Bottles, old?: number[]) => s.map((b, i) => Math.min(old ? old[i] ?? 0 : DEPTH, b.length - topRun(b)))

/** 앞을 깊이 내다보지 않고 눈에 띄는 수를 두는 이용자. 끝까지 풀면 true */
export function tryWater(start: Bottles, r: Rng): boolean {
  let s = start; const seen = new Set([keyOf(s)])
  for (let step = 0; step < 300; step++) {
    if (solved(s)) return true
    let best: Bottles | undefined, top = -1
    for (const m of moves(s)) {
      const next = pour(s, m), k = keyOf(next); if (seen.has(k)) continue
      const a = next[m[0]]!, b = next[m[1]]!, run = topRun(s[m[0]]!), whole = amount(s, m) === run
      const score = (full(b) ? 6 : 0) + (s[m[1]]!.length ? 2 : 0) + (!a.length ? 2 : 0) + (whole ? 1 : -2) + r() * 3
      if (score > top) { top = score; best = next }
    }
    if (!best) return false
    s = best; seen.add(keyOf(s))
  }
  return false
}
/** 눈에 띄는 수만 두어도 끝까지 풀리는 비율의 목표. 1판 100%에서 30판 4%까지 */
export const waterTarget = (stage: number) => 1 - .96 * ((stage - 1) / (WATER_STAGES - 1)) ** .8
export function makeWater(stage: number, r: Rng, tries = 10): WaterProblem {
  const { colors, empty } = WATERS[stage - 1]!, base = Array.from({ length: colors > 8 ? INK_COUNT : 8 }, (_, i) => i)
  let best: Bottles | undefined, gap = 9
  for (let t = 0; t < tries || !best; t++) {
    // 고른 색에서 뽑아 낮은 판에서도 매번 다른 색이 나온다
    const use = pick(base, colors, r), all = use.flatMap(c => Array<number>(DEPTH).fill(c)), mixed = pick(all, all.length, r)
    const bottles: Bottles = [...use.map((_, i) => mixed.slice(i * DEPTH, (i + 1) * DEPTH)), ...Array.from({ length: empty }, () => [])]
    // 처음부터 다 모인 병이 있으면 싱거우니 다시 섞는다
    if (bottles.some(full) || !solve(bottles, 6000)) continue
    let wins = 0; for (let i = 0; i < 20; i++) if (tryWater(bottles, r)) wins++
    const d = Math.abs(wins / 20 - waterTarget(stage)); if (d < gap) { gap = d; best = bottles }
    if (gap < .04) break
  }
  return { stage, bottles: best! }
}
